// O leitor de páginas do Apud (5f-5b): pede um endereço da internet e devolve o texto, o código de resposta e o
// tipo do conteúdo. Serve a duas coisas: cadastrar uma obra pelo endereço de uma página e consultar o Crossref, a
// BrasilAPI e a Open Library (que os sites do programa não deixam uma página de fora ler).
//
// Os limites existem para o leitor ser seguro e nunca travar o Apud:
// - só http e https, só GET, sem cookies e sem usuário e senha no endereço;
// - um limite de tempo (o do pedido inteiro) e um de tamanho (lido já descompactado);
// - poucos redirecionamentos, e cada um é conferido de novo, como se fosse um endereço novo;
// - **nunca a rede local**: localhost, 127.x, 10.x, 192.168.x, 172.16 a 31.x e afins (e os nomes sem ponto, .local,
//   .internal...). Uma página não pode fazer o Apud falar com os aparelhos da casa ou da empresa da pessoa.
//   A conferência é do endereço que o nome resolve (não do nome), então "127.1" ou um nome que aponta para a rede
//   de casa também são recusados.
//
// Esta caixa não usa nada do Tauri: `cargo test --manifest-path src-tauri/leitor/Cargo.toml`.

use std::net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr, ToSocketAddrs};
use std::sync::mpsc;
use std::sync::Arc;
use std::time::{Duration, Instant};

use ureq::http::Uri;
use ureq::tls::{RootCerts, TlsConfig, TlsProvider};
use ureq::unversioned::resolver::{DefaultResolver, ResolvedSocketAddrs, Resolver};
use ureq::unversioned::transport::{DefaultConnector, NextTimeout};
use ureq::Agent;

/// Quanto esperar o pedido inteiro (o mesmo LIMITE_DA_CONSULTA_MS da interface, 15 s).
pub const LIMITE_DE_TEMPO: Duration = Duration::from_millis(15_000);
/// O maior corpo aceito, já descompactado: 4 MB. Uma página de revista tem menos de 1 MB.
pub const LIMITE_DE_BYTES: usize = 4 * 1024 * 1024;
/// Quantos redirecionamentos seguir.
pub const MAXIMO_DE_REDIRECIONAMENTOS: u32 = 5;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Erro {
    /// O endereço não é um endereço que o leitor aceita (não é http/https, está torto, tem usuário e senha).
    Invalido,
    /// O endereço leva à rede local (ou a um aparelho que não é da internet).
    RedeLocal,
    /// Não deu para falar com o servidor (sem internet, nome que não existe, certificado recusado…).
    SemInternet,
    /// O servidor não respondeu a tempo.
    Demorou,
    /// A página passa do limite de tamanho.
    GrandeDemais,
    /// Redirecionamentos demais (ou em círculo).
    RedirecionamentosDemais,
}

impl Erro {
    /// O texto curto que a interface lê.
    pub fn codigo(&self) -> &'static str {
        match self {
            Erro::Invalido => "invalido",
            Erro::RedeLocal => "rede-local",
            Erro::SemInternet => "sem-internet",
            Erro::Demorou => "demorou",
            Erro::GrandeDemais => "grande-demais",
            Erro::RedirecionamentosDemais => "redirecionamentos",
        }
    }
}

#[derive(Debug, Clone)]
pub struct Opcoes {
    pub limite_de_tempo: Duration,
    pub limite_de_bytes: usize,
    pub max_redirecionamentos: u32,
    /// O "User-Agent": o nome do Apud e um contato (o Crossref pede isso).
    pub user_agent: String,
    /// O "Accept": o tipo de conteúdo que se quer (JSON ou HTML).
    pub aceitar: String,
    /// Só os testes: uma porta da própria máquina que pode ser usada (o servidor de mentira dos testes).
    #[cfg(test)]
    pub porta_de_prova: Option<u16>,
}

impl Opcoes {
    pub fn novo(user_agent: impl Into<String>, aceitar: impl Into<String>) -> Self {
        Opcoes {
            limite_de_tempo: LIMITE_DE_TEMPO,
            limite_de_bytes: LIMITE_DE_BYTES,
            max_redirecionamentos: MAXIMO_DE_REDIRECIONAMENTOS,
            user_agent: user_agent.into(),
            aceitar: aceitar.into(),
            #[cfg(test)]
            porta_de_prova: None,
        }
    }

    fn porta_liberada(&self) -> Option<u16> {
        #[cfg(test)]
        {
            self.porta_de_prova
        }
        #[cfg(not(test))]
        {
            None
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Pagina {
    /// O código de resposta (200, 404…). Os que não são 2xx também voltam, para a interface decidir.
    pub status: u16,
    /// O tipo do conteúdo, sem os parâmetros e em minúsculas ("text/html", "application/json").
    pub tipo: String,
    /// O endereço depois dos redirecionamentos.
    pub endereco_final: String,
    /// O corpo, já em texto (UTF-8), pelo "charset" do servidor ou da página.
    pub texto: String,
}

// ---------------------------------------------------------------------------------------------------------------
// Quem pode ser visitado

/// O endereço de IP é da internet de verdade (nada de rede local, loopback, reservado ou multicast)?
pub fn ip_publico(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => v4_publico(v4),
        IpAddr::V6(v6) => v6_publico(v6),
    }
}

fn v4_publico(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();
    !(a == 0                                   // 0.0.0.0/8 ("esta rede")
        || a == 10                             // 10.0.0.0/8
        || a == 127                            // loopback
        || (a == 100 && (64..=127).contains(&b)) // 100.64.0.0/10 (compartilhado das operadoras)
        || (a == 169 && b == 254)              // 169.254.0.0/16 (link-local, inclui os "metadados" das nuvens)
        || (a == 172 && (16..=31).contains(&b)) // 172.16.0.0/12
        || (a == 192 && b == 0 && c == 0)      // 192.0.0.0/24
        || (a == 192 && b == 0 && c == 2)      // 192.0.2.0/24 (exemplos)
        || (a == 192 && b == 168)              // 192.168.0.0/16
        || (a == 198 && (b == 18 || b == 19))  // 198.18.0.0/15 (testes de rede)
        || (a == 198 && b == 51 && c == 100)   // 198.51.100.0/24 (exemplos)
        || (a == 203 && b == 0 && c == 113)    // 203.0.113.0/24 (exemplos)
        || a >= 224) // multicast, reservados e 255.255.255.255
}

fn v6_publico(ip: Ipv6Addr) -> bool {
    // ::ffff:a.b.c.d é um IPv4 escrito em IPv6: vale a regra do IPv4.
    if let Some(v4) = ip.to_ipv4_mapped() {
        return v4_publico(v4);
    }
    let s = ip.segments();
    // 64:ff9b::/96 (NAT64) e 2002::/16 (6to4) levam um IPv4 dentro.
    if s[0] == 0x64 && s[1] == 0xff9b && s[2..6] == [0, 0, 0, 0] {
        let v4 = Ipv4Addr::new((s[6] >> 8) as u8, s[6] as u8, (s[7] >> 8) as u8, s[7] as u8);
        return v4_publico(v4);
    }
    // ::a.b.c.d, o IPv4 "compatível" (forma antiga, sem o ffff): vale a regra do IPv4. Inclui :: e ::1. (R0c-8, A-S4)
    if s[..6] == [0, 0, 0, 0, 0, 0] {
        let v4 = Ipv4Addr::new((s[6] >> 8) as u8, s[6] as u8, (s[7] >> 8) as u8, s[7] as u8);
        return v4_publico(v4);
    }
    if s[0] == 0x2002 {
        let v4 = Ipv4Addr::new((s[1] >> 8) as u8, s[1] as u8, (s[2] >> 8) as u8, s[2] as u8);
        return v4_publico(v4);
    }
    !(ip.is_unspecified()                        // ::
        || ip.is_loopback()                      // ::1
        || (s[0] & 0xfe00) == 0xfc00             // fc00::/7 (privado)
        || (s[0] & 0xffc0) == 0xfe80             // fe80::/10 (link-local)
        || (s[0] & 0xffc0) == 0xfec0             // fec0::/10 (site-local, antigo)
        || (s[0] & 0xff00) == 0xff00             // ff00::/8 (multicast)
        || (s[0] == 0x2001 && s[1] == 0x0db8)    // 2001:db8::/32 (exemplos)
        || (s[0] == 0x0064 && s[1] == 0xff9b && s[2] == 1) // 64:ff9b:1::/48 (NAT64 de uso local)
        || (s[0] == 0x2001 && s[1] < 0x0200)     // 2001::/23 (Teredo e os blocos de protocolo da IANA)
        || (s[0] == 0x3fff && s[1] < 0x1000)     // 3fff::/20 (exemplos)
        || s[0] == 0x5f00                        // 5f00::/16 (SRv6)
        || (s[0] == 0x0100 && s[1..4] == [0, 0, 0])) // 100::/64 (descarte)
}

/// O nome é de um aparelho da rede local? (Antes mesmo de perguntar o endereço dele.)
fn nome_local(host: &str) -> bool {
    let h = host.trim_end_matches('.').to_ascii_lowercase();
    if h.is_empty() || !h.contains('.') {
        return true; // "localhost", "servidor", "impressora": nomes sem ponto são da rede local
    }
    const FINAIS: [&str; 8] = [".localhost", ".local", ".localdomain", ".internal", ".intranet", ".lan", ".home", ".home.arpa"];
    FINAIS.iter().any(|f| h.ends_with(f))
}

/// A última parte do nome (o que vem depois do último ponto) é só número, ou um número em hexadecimal ("0x7f")?
fn ultima_parte_numerica(host: &str) -> bool {
    let ultima = host.trim_end_matches('.').rsplit('.').next().unwrap_or("");
    let hexa = ultima.strip_prefix("0x").or_else(|| ultima.strip_prefix("0X"));
    !ultima.is_empty() && (ultima.chars().all(|c| c.is_ascii_digit()) || hexa.is_some_and(|h| h.chars().all(|c| c.is_ascii_hexdigit())))
}

/// O que o leitor precisa saber do endereço: o `Uri`, o nome e a porta.
struct Alvo {
    uri: Uri,
    host: String,
    porta: u16,
}

/// Confere o endereço (a forma e o nome) e o separa. Não faz nenhuma consulta de rede.
fn conferir_endereco(endereco: &str, opcoes: &Opcoes) -> Result<Alvo, Erro> {
    let endereco = endereco.trim();
    let sem_fragmento = endereco.split('#').next().unwrap_or("");
    let uri: Uri = sem_fragmento.parse().map_err(|_| Erro::Invalido)?;
    let esquema = uri.scheme_str().ok_or(Erro::Invalido)?;
    if esquema != "http" && esquema != "https" {
        return Err(Erro::Invalido);
    }
    let autoridade = uri.authority().ok_or(Erro::Invalido)?;
    if autoridade.as_str().contains('@') {
        return Err(Erro::Invalido); // usuário e senha no endereço: não
    }
    let host = autoridade.host().trim_start_matches('[').trim_end_matches(']').to_string();
    let porta = autoridade.port_u16().unwrap_or(if esquema == "https" { 443 } else { 80 });
    if let Ok(ip) = host.parse::<IpAddr>() {
        let liberado = ip.is_loopback() && opcoes.porta_liberada() == Some(porta);
        if !liberado && !ip_publico(ip) {
            return Err(Erro::RedeLocal);
        }
    } else if nome_local(&host) {
        return Err(Erro::RedeLocal);
    } else if ultima_parte_numerica(&host) {
        // "127.1", "2130706433", "0x7f.1": formas antigas de escrever um IP. Nenhum site de verdade termina em número.
        return Err(Erro::Invalido);
    }
    Ok(Alvo { uri, host, porta })
}

/// Pergunta o endereço de um nome, esperando no máximo `prazo`. Todos os endereços têm de ser da internet.
fn resolver_publico(host: &str, porta: u16, prazo: Duration, opcoes: &Opcoes) -> Result<(), Erro> {
    if host.parse::<IpAddr>().is_ok() {
        return Ok(()); // um IP escrito já foi conferido em conferir_endereco
    }
    let (envia, recebe) = mpsc::channel();
    let nome = format!("{host}:{porta}");
    std::thread::spawn(move || {
        let _ = envia.send(nome.to_socket_addrs().map(|i| i.collect::<Vec<_>>()));
    });
    let enderecos = match recebe.recv_timeout(prazo) {
        Ok(Ok(v)) if !v.is_empty() => v,
        // O nome não resolveu aqui. Atrás de um proxy (o de uma faculdade, por exemplo), é o proxy que resolve:
        // deixa o pedido seguir, que o ureq confere de novo ou o proxy responde. Sem proxy, o pedido falha sozinho.
        Ok(_) => return Ok(()),
        Err(_) => return Err(Erro::Demorou),
    };
    if enderecos.iter().all(|a| endereco_liberado(a, opcoes)) {
        Ok(())
    } else {
        Err(Erro::RedeLocal)
    }
}

fn endereco_liberado(a: &SocketAddr, opcoes: &Opcoes) -> bool {
    ip_publico(a.ip()) || (a.ip().is_loopback() && opcoes.porta_liberada() == Some(a.port()))
}

/// O "resolvedor" do ureq: o mesmo de sempre, mas recusa o nome que leva à rede local. Vale também no instante
/// de conectar, quando o nome pode já ter outro endereço (o que um site mal-intencionado faria).
#[derive(Debug)]
struct ResolvedorPublico {
    #[cfg(test)]
    porta_de_prova: Option<u16>,
}

impl Resolver for ResolvedorPublico {
    fn resolve(&self, uri: &Uri, config: &ureq::config::Config, timeout: NextTimeout) -> Result<ResolvedSocketAddrs, ureq::Error> {
        let enderecos = DefaultResolver::default().resolve(uri, config, timeout)?;
        // Atrás de um proxy, o que se resolve aqui é o endereço do proxy (que em redes de faculdade e de empresa é
        // da rede local, e está certo): o destino foi conferido antes, em `resolver_publico`.
        if config.proxy().is_some() {
            return Ok(enderecos);
        }
        #[cfg(test)]
        let liberada = self.porta_de_prova;
        #[cfg(not(test))]
        let liberada: Option<u16> = None;
        let todos = enderecos.iter().all(|a| ip_publico(a.ip()) || (a.ip().is_loopback() && liberada == Some(a.port())));
        if todos {
            Ok(enderecos)
        } else {
            Err(ureq::Error::HostNotFound)
        }
    }
}

// ---------------------------------------------------------------------------------------------------------------
// O pedido

fn montar_agente(opcoes: &Opcoes, prazo: Duration) -> Result<Agent, Erro> {
    // O provedor "ring" é o que não pede compilador extra no Windows; o aviso é só de que ele ainda não tem criptografia pós-quântica.
    #[allow(deprecated)]
    let provedor = rustls::crypto::ring::default_provider();
    let tls = TlsConfig::builder()
        .provider(TlsProvider::Rustls)
        .unversioned_rustls_crypto_provider(Arc::new(provedor))
        .root_certs(RootCerts::PlatformVerifier)
        .build();
    let config = Agent::config_builder()
        .max_redirects(0) // os redirecionamentos são nossos: cada um é conferido
        .http_status_as_error(false)
        .timeout_global(Some(prazo))
        .tls_config(tls)
        .user_agent(opcoes.user_agent.as_str());
    // Nos testes, a máquina local não passa por proxy nenhum.
    #[cfg(test)]
    let config = if opcoes.porta_de_prova.is_some() { config.proxy(None) } else { config };
    let resolvedor = ResolvedorPublico {
        #[cfg(test)]
        porta_de_prova: opcoes.porta_de_prova,
    };
    Ok(Agent::with_parts(config.build(), DefaultConnector::default(), resolvedor))
}

fn erro_da_rede(e: &ureq::Error) -> Erro {
    match e {
        ureq::Error::Timeout(_) => Erro::Demorou,
        ureq::Error::BodyExceedsLimit(_) => Erro::GrandeDemais,
        ureq::Error::HostNotFound => Erro::SemInternet,
        _ => Erro::SemInternet,
    }
}

/// Pede o endereço (GET) e devolve a página, seguindo no máximo `max_redirecionamentos` redirecionamentos.
pub fn ler_pagina(endereco: &str, opcoes: &Opcoes) -> Result<Pagina, Erro> {
    let inicio = Instant::now();
    let agente = montar_agente(opcoes, opcoes.limite_de_tempo)?;
    let mut atual = endereco.trim().split('#').next().unwrap_or("").to_string();
    let mut visitados: Vec<String> = Vec::new();

    for _ in 0..=opcoes.max_redirecionamentos {
        let restante = opcoes.limite_de_tempo.checked_sub(inicio.elapsed()).ok_or(Erro::Demorou)?;
        let alvo = conferir_endereco(&atual, opcoes)?;
        resolver_publico(&alvo.host, alvo.porta, restante, opcoes)?;
        if visitados.contains(&atual) {
            return Err(Erro::RedirecionamentosDemais);
        }
        visitados.push(atual.clone());

        let restante = opcoes.limite_de_tempo.checked_sub(inicio.elapsed()).ok_or(Erro::Demorou)?;
        let mut resposta = agente
            .get(alvo.uri.to_string().as_str())
            .config()
            .timeout_global(Some(restante))
            .build()
            .header("Accept", opcoes.aceitar.as_str())
            .header("Accept-Language", "pt-BR,pt;q=0.9,en;q=0.5")
            .call()
            .map_err(|e| erro_da_rede(&e))?;
        let status = resposta.status().as_u16();

        if matches!(status, 301 | 302 | 303 | 307 | 308) {
            let destino = resposta
                .headers()
                .get("location")
                .and_then(|v| v.to_str().ok())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty());
            let Some(destino) = destino else {
                return Err(Erro::SemInternet);
            };
            atual = juntar_endereco(&alvo.uri, &destino).ok_or(Erro::Invalido)?;
            continue;
        }

        let tipo = resposta
            .headers()
            .get("content-type")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_string();
        let bytes = resposta
            .body_mut()
            .with_config()
            .limit(opcoes.limite_de_bytes as u64)
            .read_to_vec()
            .map_err(|e| erro_da_rede(&e))?;
        return Ok(Pagina { status, tipo: tipo_sem_parametros(&tipo), endereco_final: atual, texto: decodificar(&bytes, &tipo) });
    }
    Err(Erro::RedirecionamentosDemais)
}

fn tipo_sem_parametros(tipo: &str) -> String {
    tipo.split(';').next().unwrap_or("").trim().to_ascii_lowercase()
}

/// Resolve o `Location` de um redirecionamento (absoluto, "//host/x", "/x" ou relativo) a partir do endereço atual.
fn juntar_endereco(base: &Uri, destino: &str) -> Option<String> {
    let destino = destino.split('#').next().unwrap_or("");
    let esquema = base.scheme_str()?;
    let autoridade = base.authority()?.as_str();
    if destino.starts_with("http://") || destino.starts_with("https://") {
        return Some(destino.to_string());
    }
    if let Some(resto) = destino.strip_prefix("//") {
        return Some(format!("{esquema}://{resto}"));
    }
    if destino.starts_with('/') {
        return Some(format!("{esquema}://{autoridade}{destino}"));
    }
    if destino.starts_with('?') {
        return Some(format!("{esquema}://{autoridade}{}{destino}", base.path()));
    }
    // Relativo: troca o último pedaço do caminho.
    let caminho = base.path();
    let pasta = &caminho[..caminho.rfind('/').map(|i| i + 1).unwrap_or(0)];
    Some(format!("{esquema}://{autoridade}{pasta}{destino}"))
}

// ---------------------------------------------------------------------------------------------------------------
// O texto

/// Transforma os bytes em texto: pelo "charset" do servidor; senão pela marca no começo (BOM); senão pelo
/// `<meta charset>` da página; senão UTF-8, e, se não for UTF-8 válido, windows-1252 (o das páginas antigas).
pub fn decodificar(bytes: &[u8], content_type: &str) -> String {
    if let Some((codificacao, tamanho)) = encoding_rs::Encoding::for_bom(bytes) {
        return codificacao.decode_without_bom_handling(&bytes[tamanho..]).0.into_owned();
    }
    let da_cabecalho = charset_do_cabecalho(content_type);
    let escolhida = da_cabecalho.or_else(|| charset_da_pagina(bytes));
    if let Some(c) = escolhida {
        return c.decode_without_bom_handling(bytes).0.into_owned();
    }
    match std::str::from_utf8(bytes) {
        Ok(s) => s.to_string(),
        Err(_) => encoding_rs::WINDOWS_1252.decode_without_bom_handling(bytes).0.into_owned(),
    }
}

fn charset_do_cabecalho(content_type: &str) -> Option<&'static encoding_rs::Encoding> {
    let minusculo = content_type.to_ascii_lowercase();
    let depois = minusculo.split("charset=").nth(1)?;
    let nome = depois.split(';').next()?.trim().trim_matches('"').trim_matches('\'');
    encoding_rs::Encoding::for_label(nome.as_bytes())
}

/// Procura `charset=xxx` nos primeiros 4 KB (a marca `<meta charset>` e o `<meta http-equiv>` antigo).
fn charset_da_pagina(bytes: &[u8]) -> Option<&'static encoding_rs::Encoding> {
    let inicio = &bytes[..bytes.len().min(4096)];
    let texto: String = inicio.iter().map(|&b| if b.is_ascii() { (b as char).to_ascii_lowercase() } else { ' ' }).collect();
    let pos = texto.find("charset")?;
    let resto = texto[pos + "charset".len()..].trim_start();
    let resto = resto.strip_prefix('=')?.trim_start();
    let resto = resto.trim_start_matches(['"', '\'']);
    let nome: String = resto.chars().take_while(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_' || *c == ':').collect();
    encoding_rs::Encoding::for_label(nome.as_bytes())
}

#[cfg(test)]
mod testes;
