// Os testes do leitor: as regras de segurança (sem internet) e um servidor de mentira na própria máquina.

use super::*;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::thread;

fn ip(s: &str) -> IpAddr {
    s.parse().unwrap()
}

#[test]
fn a_rede_local_nunca_e_publica() {
    for s in [
        "127.0.0.1", "127.255.255.254", "10.0.0.1", "10.255.1.1", "192.168.0.1", "192.168.255.255", "172.16.0.1", "172.31.255.255", "169.254.169.254",
        "0.0.0.0", "100.64.0.1", "192.0.0.5", "198.18.0.1", "224.0.0.1", "255.255.255.255", "240.0.0.1",
        "::1", "::", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "2001:db8::1",
        "::ffff:127.0.0.1", "::ffff:192.168.1.1", "::ffff:10.0.0.1", "64:ff9b::7f00:1", "2002:c0a8:101::1",
    ] {
        assert!(!ip_publico(ip(s)), "{s} devia ser recusado");
    }
}

/// A suspeita A-S4 da revisão (R0c-8): os endereços IPv6 especiais que ainda passavam.
#[test]
fn os_ipv6_especiais_nao_sao_publicos() {
    for s in [
        "::7f00:1",            // ::127.0.0.1, o IPv4 "compatível" (forma antiga) da própria máquina
        "::c0a8:101",          // ::192.168.1.1
        "64:ff9b:1::a00:1",    // NAT64 de uso local (64:ff9b:1::/48)
        "2001::1",             // Teredo e os outros blocos de protocolo (2001::/23)
        "2001:2::1",           // testes de rede (2001:2::/48)
        "3fff::1",             // exemplos (3fff::/20)
        "5f00::1",             // SRv6 (5f00::/16)
    ] {
        assert!(!ip_publico(ip(s)), "{s} devia ser recusado");
    }
    // E a internet de verdade continua: um IPv4 público dentro do IPv6 "compatível", e os blocos vizinhos.
    for s in ["::808:808", "2001:4860:4860::8888", "2001:200::1", "3ff0::1"] {
        assert!(ip_publico(ip(s)), "{s} devia ser aceito");
    }
}

#[test]
fn a_internet_de_verdade_e_publica() {
    for s in ["8.8.8.8", "1.1.1.1", "172.15.0.1", "172.32.0.1", "192.167.1.1", "100.63.0.1", "100.128.0.1", "200.17.1.1", "2606:4700:4700::1111", "2a00:1450:4001::200e", "::ffff:8.8.8.8"] {
        assert!(ip_publico(ip(s)), "{s} devia ser aceito");
    }
}

#[test]
fn os_nomes_da_rede_local_sao_recusados_antes_da_consulta() {
    for h in ["localhost", "servidor", "impressora", "meu.local", "a.b.localhost", "x.internal", "nas.lan", "roteador.home.arpa", "intranet", "x.localdomain", ""] {
        assert!(nome_local(h), "{h}");
    }
    for h in ["www.scielo.br", "periodicos.ufsc.br", "doi.org", "WWW.Exemplo.COM."] {
        assert!(!nome_local(h), "{h}");
    }
}

fn opcoes() -> Opcoes {
    Opcoes::novo("Apud/0 (prova)", "text/html")
}

#[test]
fn so_http_e_https_sem_usuario_e_senha() {
    let o = opcoes();
    for e in ["ftp://exemplo.com/a", "file:///etc/passwd", "javascript:alert(1)", "data:text/html,oi", "exemplo.com/a", "", "   ", "https://user:senha@exemplo.com/", "http://exemplo.com:80@evil.com/"] {
        assert_eq!(conferir_endereco(e, &o).err(), Some(Erro::Invalido), "{e}");
    }
}

#[test]
fn enderecos_da_rede_local_sao_recusados() {
    let o = opcoes();
    for e in [
        "http://localhost/", "http://localhost:8080/x", "http://127.0.0.1/", "http://127.1/", "http://2130706433/", "http://0x7f.0.0.1/", "http://017700000001/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://10.1.2.3/",
        "http://192.168.0.10/admin", "http://172.16.0.1/", "http://172.31.1.1:3000/", "http://169.254.169.254/latest/meta-data/", "http://servidor/", "https://impressora.local/", "http://0.0.0.0/",
    ] {
        let r = conferir_endereco(e, &o);
        // "127.1" e parecidos podem nem virar um endereço aceito: o importante é nunca passar.
        assert!(matches!(r, Err(Erro::RedeLocal) | Err(Erro::Invalido)), "{e}: {:?}", r.map(|a| a.host));
    }
}

#[test]
fn a_ultima_parte_numerica_e_um_ip_disfarcado() {
    for h in ["127.1", "2130706433", "0x7f.1", "10.1", "exemplo.123"] {
        assert!(ultima_parte_numerica(h), "{h}");
    }
    for h in ["www.scielo.br", "exemplo.com.", "a1.b2.co"] {
        assert!(!ultima_parte_numerica(h), "{h}");
    }
}

#[test]
fn um_endereco_da_internet_passa_e_perde_o_fragmento() {
    let a = conferir_endereco(" https://www.scielo.br/j/x/a/abc/?lang=pt#referencias ", &opcoes()).unwrap();
    assert_eq!(a.host, "www.scielo.br");
    assert_eq!(a.porta, 443);
    assert_eq!(a.uri.to_string(), "https://www.scielo.br/j/x/a/abc/?lang=pt");
    assert_eq!(conferir_endereco("http://exemplo.com.br:8080/a", &opcoes()).unwrap().porta, 8080);
}

#[test]
fn o_location_do_redirecionamento_se_resolve_a_partir_do_endereco_atual() {
    let base: Uri = "https://exemplo.com/a/b/c.html?x=1".parse().unwrap();
    assert_eq!(juntar_endereco(&base, "https://outro.com/z").as_deref(), Some("https://outro.com/z"));
    assert_eq!(juntar_endereco(&base, "//cdn.com/z").as_deref(), Some("https://cdn.com/z"));
    assert_eq!(juntar_endereco(&base, "/raiz").as_deref(), Some("https://exemplo.com/raiz"));
    assert_eq!(juntar_endereco(&base, "d.html").as_deref(), Some("https://exemplo.com/a/b/d.html"));
    assert_eq!(juntar_endereco(&base, "?y=2").as_deref(), Some("https://exemplo.com/a/b/c.html?y=2"));
    assert_eq!(juntar_endereco(&base, "/p#ancora").as_deref(), Some("https://exemplo.com/p"));
}

#[test]
fn o_texto_vem_pelo_charset_certo() {
    let latin1 = b"Educa\xe7\xe3o em S\xe3o Paulo";
    assert_eq!(decodificar(latin1, "text/html; charset=ISO-8859-1"), "Educação em São Paulo");
    // Sem charset no servidor, a própria página diz.
    let mut pagina = b"<html><head><meta charset=\"iso-8859-1\"></head><body>".to_vec();
    pagina.extend_from_slice(b"Cr\xedtica");
    assert!(decodificar(&pagina, "text/html").ends_with("Crítica"));
    let antiga = b"<meta http-equiv=\"Content-Type\" content=\"text/html; charset=windows-1252\">Jos\xe9";
    assert!(decodificar(antiga, "").ends_with("José"));
    // BOM do UTF-8 sai do texto.
    assert_eq!(decodificar(b"\xef\xbb\xbfol\xc3\xa1", ""), "olá");
    // Sem nada dizendo: UTF-8 se for válido, senão windows-1252.
    assert_eq!(decodificar("ação".as_bytes(), "text/html"), "ação");
    assert_eq!(decodificar(b"a\xe7\xe3o", "text/html"), "ação");
    // Um charset que não existe não derruba nada.
    assert_eq!(decodificar("ok".as_bytes(), "text/html; charset=xyz-123"), "ok");
}

#[test]
fn o_tipo_vem_sem_parametros() {
    assert_eq!(tipo_sem_parametros("Text/HTML; charset=UTF-8"), "text/html");
    assert_eq!(tipo_sem_parametros("application/json"), "application/json");
    assert_eq!(tipo_sem_parametros(""), "");
}

#[test]
fn o_erro_tem_um_codigo_para_a_interface() {
    assert_eq!(Erro::RedeLocal.codigo(), "rede-local");
    assert_eq!(Erro::Demorou.codigo(), "demorou");
    assert_eq!(Erro::GrandeDemais.codigo(), "grande-demais");
}

// --- O servidor de mentira ------------------------------------------------------------------------------------

/// Responde a cada pedido com o que `resposta(caminho)` mandar (os bytes do pedido HTTP inteiro).
/// Devolve a porta. A thread acaba quando o teste termina.
fn servidor(resposta: impl Fn(&str, &str) -> Vec<u8> + Send + Sync + 'static) -> u16 {
    let ouvinte = TcpListener::bind("127.0.0.1:0").unwrap();
    let porta = ouvinte.local_addr().unwrap().port();
    thread::spawn(move || {
        let resposta = Arc::new(resposta);
        for conexao in ouvinte.incoming() {
            let Ok(mut c) = conexao else { break };
            let resposta = resposta.clone();
            thread::spawn(move || {
                let mut lido = Vec::new();
                let mut buf = [0u8; 1024];
                while !lido.windows(4).any(|j| j == b"\r\n\r\n") {
                    match c.read(&mut buf) {
                        Ok(0) | Err(_) => return,
                        Ok(n) => lido.extend_from_slice(&buf[..n]),
                    }
                }
                let pedido = String::from_utf8_lossy(&lido).to_string();
                let linha = pedido.lines().next().unwrap_or("");
                let caminho = linha.split(' ').nth(1).unwrap_or("/").to_string();
                let _ = c.write_all(&resposta(&caminho, &pedido));
                let _ = c.flush();
            });
        }
    });
    porta
}

fn http(status: &str, cabecalhos: &[(&str, &str)], corpo: &[u8]) -> Vec<u8> {
    let mut r = format!("HTTP/1.1 {status}\r\nConnection: close\r\nContent-Length: {}\r\n", corpo.len());
    for (k, v) in cabecalhos {
        r.push_str(&format!("{k}: {v}\r\n"));
    }
    r.push_str("\r\n");
    let mut bytes = r.into_bytes();
    bytes.extend_from_slice(corpo);
    bytes
}

fn de_prova(porta: u16) -> Opcoes {
    let mut o = opcoes();
    o.porta_de_prova = Some(porta);
    o.limite_de_tempo = Duration::from_secs(5);
    o
}

fn endereco(porta: u16, caminho: &str) -> String {
    format!("http://127.0.0.1:{porta}{caminho}")
}

#[test]
fn le_uma_pagina_com_o_codigo_o_tipo_e_o_texto() {
    let porta = servidor(|_, _| http("200 OK", &[("Content-Type", "text/html; charset=ISO-8859-1")], b"<title>Educa\xe7\xe3o</title>"));
    let p = ler_pagina(&endereco(porta, "/artigo#x"), &de_prova(porta)).unwrap();
    assert_eq!(p.status, 200);
    assert_eq!(p.tipo, "text/html");
    assert_eq!(p.texto, "<title>Educação</title>");
    assert_eq!(p.endereco_final, endereco(porta, "/artigo"));
}

#[test]
fn manda_o_user_agent_e_o_accept_e_nenhum_cookie() {
    let porta = servidor(|_, pedido| http("200 OK", &[("Content-Type", "text/plain")], pedido.as_bytes()));
    let mut o = de_prova(porta);
    o.aceitar = "application/json".into();
    let p = ler_pagina(&endereco(porta, "/"), &o).unwrap();
    let minusculo = p.texto.to_ascii_lowercase();
    assert!(minusculo.starts_with("get / http/1.1"), "{}", p.texto);
    assert!(minusculo.contains("user-agent: apud/0 (prova)"), "{}", p.texto);
    assert!(minusculo.contains("accept: application/json"), "{}", p.texto);
    assert!(!minusculo.contains("cookie:"), "{}", p.texto);
}

#[test]
fn a_resposta_que_nao_e_2xx_volta_com_o_codigo() {
    let porta = servidor(|c, _| if c == "/some" { http("404 Not Found", &[("Content-Type", "text/html")], b"nada") } else { http("503 Service Unavailable", &[], b"") });
    assert_eq!(ler_pagina(&endereco(porta, "/some"), &de_prova(porta)).unwrap().status, 404);
    assert_eq!(ler_pagina(&endereco(porta, "/x"), &de_prova(porta)).unwrap().status, 503);
}

#[test]
fn segue_redirecionamentos_absolutos_e_relativos() {
    let porta = servidor(|c, _| match c {
        "/a" => http("301 Moved Permanently", &[("Location", "/b/c")], b""),
        "/b/c" => http("302 Found", &[("Location", "d")], b""),
        "/b/d" => http("200 OK", &[("Content-Type", "text/html")], b"chegou"),
        _ => http("404 Not Found", &[], b""),
    });
    let p = ler_pagina(&endereco(porta, "/a"), &de_prova(porta)).unwrap();
    assert_eq!(p.texto, "chegou");
    assert_eq!(p.endereco_final, endereco(porta, "/b/d"));
}

#[test]
fn redirecionamentos_demais_ou_em_circulo_sao_recusados() {
    let porta = servidor(|c, _| {
        let n: u32 = c.trim_start_matches("/r").parse().unwrap_or(0);
        http("302 Found", &[("Location", &format!("/r{}", n + 1))], b"")
    });
    assert_eq!(ler_pagina(&endereco(porta, "/r0"), &de_prova(porta)).err(), Some(Erro::RedirecionamentosDemais));
    let em_circulo = servidor(|_, _| http("302 Found", &[("Location", "/mesmo")], b""));
    assert_eq!(ler_pagina(&endereco(em_circulo, "/mesmo"), &de_prova(em_circulo)).err(), Some(Erro::RedirecionamentosDemais));
}

#[test]
fn um_redirecionamento_para_a_rede_local_e_recusado_sem_ir_la() {
    for destino in ["http://192.168.0.1/admin", "http://localhost:9/", "http://10.0.0.5/", "http://[::1]/", "http://169.254.169.254/latest/meta-data/", "http://servidor/x"] {
        let d = destino.to_string();
        let porta = servidor(move |_, _| http("302 Found", &[("Location", &d)], b""));
        assert_eq!(ler_pagina(&endereco(porta, "/"), &de_prova(porta)).err(), Some(Erro::RedeLocal), "{destino}");
    }
    // Para outra porta da própria máquina (que não é a de prova), também não.
    let porta = servidor(|_, _| http("302 Found", &[("Location", "http://127.0.0.1:1/")], b""));
    assert_eq!(ler_pagina(&endereco(porta, "/"), &de_prova(porta)).err(), Some(Erro::RedeLocal));
}

#[test]
fn sem_a_porta_de_prova_a_propria_maquina_e_recusada() {
    let porta = servidor(|_, _| http("200 OK", &[], b"segredo"));
    assert_eq!(ler_pagina(&endereco(porta, "/"), &opcoes()).err(), Some(Erro::RedeLocal));
    assert_eq!(ler_pagina("http://localhost/", &opcoes()).err(), Some(Erro::RedeLocal));
    assert_eq!(ler_pagina("http://192.168.1.1/", &opcoes()).err(), Some(Erro::RedeLocal));
}

#[test]
fn a_pagina_grande_demais_e_recusada() {
    let grande = vec![b'a'; 3000];
    let porta = servidor(move |_, _| http("200 OK", &[("Content-Type", "text/html")], &grande));
    let mut o = de_prova(porta);
    o.limite_de_bytes = 2000;
    assert_eq!(ler_pagina(&endereco(porta, "/"), &o).err(), Some(Erro::GrandeDemais));
    o.limite_de_bytes = 3000;
    assert_eq!(ler_pagina(&endereco(porta, "/"), &o).unwrap().texto.len(), 3000);
}

#[test]
fn o_servidor_que_nao_responde_estoura_o_tempo() {
    let porta = servidor(|_, _| {
        thread::sleep(Duration::from_secs(3));
        http("200 OK", &[], b"tarde")
    });
    let mut o = de_prova(porta);
    o.limite_de_tempo = Duration::from_millis(400);
    let inicio = Instant::now();
    assert_eq!(ler_pagina(&endereco(porta, "/"), &o).err(), Some(Erro::Demorou));
    assert!(inicio.elapsed() < Duration::from_secs(2), "demorou {:?}", inicio.elapsed());
}

#[test]
fn o_servidor_que_pinga_aos_poucos_tambem_estoura_o_tempo_total() {
    // Manda um pedaço do corpo por vez: o tempo vale para o pedido inteiro, e não para cada pedaço.
    let ouvinte = TcpListener::bind("127.0.0.1:0").unwrap();
    let porta = ouvinte.local_addr().unwrap().port();
    thread::spawn(move || {
        for c in ouvinte.incoming() {
            let Ok(mut c) = c else { break };
            thread::spawn(move || {
                let mut b = [0u8; 2048];
                let _ = c.read(&mut b);
                let _ = c.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 100000\r\nContent-Type: text/html\r\n\r\n");
                for _ in 0..50 {
                    if c.write_all(b"x").is_err() {
                        return;
                    }
                    thread::sleep(Duration::from_millis(100));
                }
            });
        }
    });
    let mut o = de_prova(porta);
    o.limite_de_tempo = Duration::from_millis(600);
    let inicio = Instant::now();
    assert_eq!(ler_pagina(&endereco(porta, "/"), &o).err(), Some(Erro::Demorou));
    assert!(inicio.elapsed() < Duration::from_secs(3), "demorou {:?}", inicio.elapsed());
}

#[test]
fn uma_porta_fechada_e_sem_internet() {
    // Pega uma porta livre e a solta: nada ouve ali.
    let porta = TcpListener::bind("127.0.0.1:0").unwrap().local_addr().unwrap().port();
    assert_eq!(ler_pagina(&endereco(porta, "/"), &de_prova(porta)).err(), Some(Erro::SemInternet));
}
