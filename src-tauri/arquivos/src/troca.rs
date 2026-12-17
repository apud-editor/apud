//! Trocar a pasta dos trabalhos (R6h, pendência 11), pelo "Trocar…" das Preferências.
//!
//! **Escolha do Francisco (16/12/2026): sempre leva tudo.** O Apud leva para a pasta nova os trabalhos, as pastas da
//! pessoa (inteiras, com o que tiverem dentro) e a subpasta "Arquivos do Apud" (a biblioteca, os modelos, as cópias de
//! segurança, as prévias). Os arquivos soltos que não são trabalhos (um PDF exportado, por exemplo) não são do Apud:
//! ficam onde estão, como na mudança da R3g-3.
//!
//! **As regras da mudança da R3g-3:** copiar, conferir a cópia e só então tirar do lugar antigo.
//!
//! 1. **Copiar e conferir.** Tudo é copiado primeiro para uma pasta de espera dentro da pasta nova
//!    (`PASTA_DA_TROCA`, começada por ponto); cada arquivo é gravado inteiro e lido de volta, e a cópia tem de ter o
//!    mesmo tamanho e o mesmo conteúdo, byte a byte. Se qualquer arquivo falhar, a pasta de espera sai (são só cópias),
//!    nada sai da pasta antiga, e a pasta antiga continua valendo.
//! 2. **Pôr no lugar.** Com todas as cópias conferidas, cada item passa da pasta de espera para a pasta nova (dentro
//!    do mesmo disco, de uma vez). Se um não passar, os que passaram voltam e a pasta de espera sai.
//! 3. **Passar a valer.** Quem chama grava a escolha da pasta nova (`confirmar`). Se não der, as cópias saem da pasta
//!    nova, e a antiga continua valendo.
//! 4. **Tirar da pasta antiga.** Cada arquivo antigo sai só depois de o Apud o ler de novo e ver que a pasta nova tem um
//!    igual. Um que não sai (preso pelo OneDrive, ou diferente da cópia) fica na pasta antiga, e o aviso diz quais:
//!    nada se perde, porque a pasta nova já tem tudo.
//!
//! **A pasta nova** precisa estar vazia ou ser uma pasta de trabalhos do Apud (com trabalhos ou com a subpasta do
//! Apud); a pasta de sempre (Documentos\Apud) também serve, para dar para voltar a ela. Se ela já tiver um item com o
//! mesmo nome de um que vai (maiúsculas e minúsculas não contam, como no Windows), o Apud para antes de copiar e diz
//! quais. A pasta nova não pode ficar dentro da antiga, nem a antiga dentro da nova.
//!
//! **Um trabalho aberto na hora da troca:** a troca roda na fila dos pedidos de arquivo (`Fila`), então nenhuma gravação
//! acontece no meio dela; a que chegar depois grava, pelo mesmo nome, na pasta nova. E, se mesmo assim um arquivo antigo
//! mudar entre a cópia e a hora de sair, ele não sai (passo 4).

use std::collections::HashSet;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use crate::lugares::{apagar_se_vazia, e_a_pasta_do_apud, gravar_e_conferir, ler_com_tentativas, numero_da_pasta_do_apud, remover_com_tentativas};
use crate::{gravar_atomico, nome_valido, traduzir};

/// A pasta de espera da cópia, dentro da pasta nova. Começa por ponto: o Apud não a mostra nem a leva numa troca.
pub const PASTA_DA_TROCA: &str = ".apud trocando de pasta";

/// O arquivo (na pasta de configuração do programa, fora da pasta dos trabalhos) que guarda a pasta escolhida.
pub const ARQUIVO_DA_PASTA_ESCOLHIDA: &str = "Pasta dos trabalhos.txt";

/// O que vai para a pasta nova.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TipoDoItem {
    /// Um trabalho solto (.apud) na pasta dos trabalhos.
    Trabalho,
    /// Uma pasta da pessoa, inteira.
    Pasta,
    /// A subpasta "Arquivos do Apud", inteira.
    ArquivosDoApud,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ItemDaTroca {
    pub nome: String,
    pub tipo: TipoDoItem,
}

/// O que a troca vai fazer, para a janela dizer antes de começar.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct PlanoDaTroca {
    pub antiga: PathBuf,
    pub nova: PathBuf,
    pub itens: Vec<ItemDaTroca>,
    /// Quantos trabalhos vão (os soltos e os de dentro das pastas).
    pub trabalhos: usize,
    /// Quantas pastas da pessoa vão.
    pub pastas: usize,
    /// A subpasta "Arquivos do Apud" vai junto.
    pub arquivos_do_apud: bool,
    /// Os arquivos soltos que não são trabalhos: ficam na pasta antiga.
    pub ficam: Vec<String>,
    /// Os nomes que já existem na pasta nova: com eles, a troca não começa.
    pub conflitos: Vec<String>,
    /// Por que a pasta escolhida não serve (a mesma de agora, dentro dela, com outros arquivos…).
    pub recusa: Option<String>,
}

impl PlanoDaTroca {
    /// A troca pode começar: a pasta serve e nenhum nome se repete.
    pub fn pode(&self) -> bool {
        self.recusa.is_none() && self.conflitos.is_empty()
    }

    fn recusada(mut self, motivo: impl Into<String>) -> PlanoDaTroca {
        self.recusa = Some(motivo.into());
        self
    }
}

/// Em que ponto a troca está, para o carregando dizer o que está sendo levado.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Fase {
    /// Copiando e conferindo.
    Levando,
    /// Tirando da pasta antiga o que já está conferido na nova.
    Tirando,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Andamento<'a> {
    pub fase: Fase,
    /// O arquivo da vez, com as pastas ("Pesquisa/Relato.apud").
    pub arquivo: &'a str,
    pub feitos: usize,
    pub total: usize,
}

/// Como terminou: o que não saiu da pasta antiga (a troca valeu; esses ficaram lá também).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct ResultadoDaTroca {
    pub ficaram: Vec<String>,
}

/// Nomes que o sistema põe nas pastas e que não contam como "a pasta tem arquivos".
fn e_do_sistema(nome: &str) -> bool {
    nome.starts_with('.') || nome.eq_ignore_ascii_case("desktop.ini") || nome.eq_ignore_ascii_case("thumbs.db")
}

/// O caminho de verdade (sem atalhos nem "..", com as maiúsculas do disco), ou o próprio, se ele não existe.
fn de_verdade(p: &Path) -> PathBuf {
    fs::canonicalize(p).unwrap_or_else(|_| p.to_path_buf())
}

/// Um trabalho: um arquivo .apud com um nome que o Apud aceita.
fn e_trabalho(nome: &str) -> bool {
    nome_valido(nome).is_ok()
}

/// Quantos trabalhos uma pasta da pessoa tem (os de dentro dela, como a tela Trabalhos conta).
fn trabalhos_na_pasta(pasta: &Path) -> usize {
    fs::read_dir(pasta).map_or(0, |d| d.flatten().filter(|e| e.file_type().map_or(false, |t| t.is_file()) && e_trabalho(&e.file_name().to_string_lossy())).count())
}

/// O que a troca da pasta `antiga` para a `nova` vai fazer, ou por que não pode. `padrao` é a pasta de sempre
/// (Documentos\Apud), que serve de destino mesmo com arquivos soltos (para dar para voltar a ela). Só lê: nada muda.
pub fn planejar_a_troca(antiga: &Path, nova: &Path, padrao: Option<&Path>) -> PlanoDaTroca {
    let plano = PlanoDaTroca { antiga: antiga.to_path_buf(), nova: nova.to_path_buf(), ..Default::default() };
    match fs::metadata(nova) {
        Ok(m) if m.is_dir() => {}
        Ok(_) => return plano.recusada("O que foi escolhido não é uma pasta."),
        Err(e) => return plano.recusada(format!("Não consegui abrir a pasta escolhida: {}.", traduzir(&e))),
    }
    let (a, n) = (de_verdade(antiga), de_verdade(nova));
    if a == n {
        return plano.recusada("Essa já é a pasta dos trabalhos.");
    }
    if n.starts_with(&a) {
        return plano.recusada("A pasta escolhida fica dentro da pasta dos trabalhos de agora. Escolha uma pasta fora dela.");
    }
    if a.starts_with(&n) {
        return plano.recusada("A pasta dos trabalhos de agora fica dentro da pasta escolhida. Escolha outra pasta.");
    }
    let mut plano = plano;

    // O que vai. Uma pasta dos trabalhos que não existe mais (um disco que saiu) não tem nada a levar.
    if let Ok(entradas) = fs::read_dir(antiga) {
        for entrada in entradas {
            let entrada = match entrada {
                Ok(e) => e,
                Err(e) => return plano.recusada(format!("Não consegui ler a pasta dos trabalhos: {}.", traduzir(&e))),
            };
            let nome = entrada.file_name().to_string_lossy().into_owned();
            // Os temporários das gravações e o que é escondido começam por ponto: não são da pessoa.
            if nome.starts_with('.') {
                continue;
            }
            let tipo = match entrada.file_type() {
                Ok(t) => t,
                Err(e) => return plano.recusada(format!("Não consegui ler “{nome}”: {}.", traduzir(&e))),
            };
            if tipo.is_symlink() {
                return plano.recusada(format!("“{nome}” é um atalho para outra pasta: o Apud não o leva. Tire o atalho e tente de novo."));
            }
            if tipo.is_dir() {
                if numero_da_pasta_do_apud(&nome).is_some() && e_a_pasta_do_apud(&entrada.path()) {
                    plano.arquivos_do_apud = true;
                    plano.itens.push(ItemDaTroca { nome, tipo: TipoDoItem::ArquivosDoApud });
                } else {
                    plano.pastas += 1;
                    plano.trabalhos += trabalhos_na_pasta(&entrada.path());
                    plano.itens.push(ItemDaTroca { nome, tipo: TipoDoItem::Pasta });
                }
            } else if tipo.is_file() {
                if e_trabalho(&nome) {
                    plano.trabalhos += 1;
                    plano.itens.push(ItemDaTroca { nome, tipo: TipoDoItem::Trabalho });
                } else if !e_do_sistema(&nome) {
                    plano.ficam.push(nome);
                }
            }
        }
    }
    plano.itens.sort_by(|x, y| x.nome.to_lowercase().cmp(&y.nome.to_lowercase()));
    plano.ficam.sort_by_key(|x| x.to_lowercase());

    // A pasta nova: vazia, de trabalhos do Apud, ou a de sempre.
    let na_nova: Vec<(String, PathBuf, bool)> = match fs::read_dir(nova) {
        Ok(d) => d.flatten().map(|e| (e.file_name().to_string_lossy().into_owned(), e.path(), e.file_type().map_or(false, |t| t.is_dir()))).collect(),
        Err(e) => return plano.recusada(format!("Não consegui ler a pasta escolhida: {}.", traduzir(&e))),
    };
    let visiveis: Vec<&(String, PathBuf, bool)> = na_nova.iter().filter(|(nome, _, _)| !e_do_sistema(nome)).collect();
    let apud_de_la: Vec<&String> = na_nova.iter().filter(|(nome, caminho, dir)| *dir && numero_da_pasta_do_apud(nome).is_some() && e_a_pasta_do_apud(caminho)).map(|(nome, _, _)| nome).collect();
    let de_trabalhos = !apud_de_la.is_empty() || visiveis.iter().any(|(nome, caminho, dir)| if *dir { trabalhos_na_pasta(caminho) > 0 } else { e_trabalho(nome) });
    let e_a_de_sempre = padrao.map_or(false, |p| de_verdade(p) == n);
    if !visiveis.is_empty() && !de_trabalhos && !e_a_de_sempre {
        return plano.recusada("A pasta escolhida já tem outros arquivos. Escolha uma pasta vazia ou uma pasta de trabalhos do Apud.");
    }

    // Os nomes repetidos: nada passa por cima de nada.
    let ocupados: HashSet<String> = na_nova.iter().map(|(nome, _, _)| nome.to_lowercase()).collect();
    plano.conflitos = plano.itens.iter().filter(|i| ocupados.contains(&i.nome.to_lowercase())).map(|i| i.nome.clone()).collect();
    // Duas pastas do Apud na mesma pasta dos trabalhos não podem morar juntas (cada uma com uma biblioteca).
    if plano.arquivos_do_apud {
        for nome in apud_de_la {
            if !plano.conflitos.iter().any(|c| c.eq_ignore_ascii_case(nome)) {
                plano.conflitos.push(nome.clone());
            }
        }
    }
    plano
}

/// Faz a troca que `plano` descreve (ver o começo deste arquivo). `andar` recebe cada arquivo da vez; `confirmar`
/// grava a escolha da pasta nova e passa a usá-la: só depois dele algo sai da pasta antiga.
pub fn trocar_a_pasta(plano: &PlanoDaTroca, andar: &mut dyn FnMut(&Andamento), confirmar: &mut dyn FnMut() -> Result<(), String>) -> Result<ResultadoDaTroca, String> {
    trocar_com(plano, andar, confirmar, &mut copiar_e_conferir)
}

/// Copia um arquivo e confere a cópia (o mesmo tamanho e o mesmo conteúdo, lidos de volta do disco).
fn copiar_e_conferir(de: &Path, para: &Path) -> Result<(), String> {
    let bytes = ler_com_tentativas(de)?;
    gravar_e_conferir(para, &bytes)
}

/// Uma pasta e um arquivo de dentro do que vai, com o lugar na pasta de espera e o nome que o carregando mostra.
struct DoQueVai {
    pastas: Vec<PathBuf>,
    arquivos: Vec<(PathBuf, PathBuf, String)>,
}

/// As pastas e os arquivos de dentro de `de`, com o lugar correspondente em `para`. Um atalho no caminho para tudo:
/// seguir o atalho levaria arquivos de fora da pasta dos trabalhos, e depois os tiraria de lá.
fn percorrer(de: &Path, para: &Path, rotulo: &str, lista: &mut DoQueVai) -> Result<(), String> {
    let meta = fs::symlink_metadata(de).map_err(|e| format!("Não consegui ler “{rotulo}”: {}.", traduzir(&e)))?;
    if meta.file_type().is_symlink() {
        return Err(format!("“{rotulo}” é um atalho para outra pasta: o Apud não o leva. Nada mudou de lugar."));
    }
    if meta.is_file() {
        lista.arquivos.push((de.to_path_buf(), para.to_path_buf(), rotulo.to_string()));
        return Ok(());
    }
    if !meta.is_dir() {
        return Ok(());
    }
    lista.pastas.push(para.to_path_buf());
    let mut entradas: Vec<fs::DirEntry> = fs::read_dir(de).map_err(|e| format!("Não consegui ler “{rotulo}”: {}.", traduzir(&e)))?.collect::<io::Result<_>>().map_err(|e| format!("Não consegui ler “{rotulo}”: {}.", traduzir(&e)))?;
    entradas.sort_by_key(|e| e.file_name());
    for entrada in entradas {
        let nome = entrada.file_name().to_string_lossy().into_owned();
        percorrer(&entrada.path(), &para.join(&nome), &format!("{rotulo}/{nome}"), lista)?;
    }
    Ok(())
}

fn tirar_da_nova(caminho: &Path) {
    let _ = if caminho.is_dir() { fs::remove_dir_all(caminho) } else { fs::remove_file(caminho) };
}

/// A troca, com o jeito de copiar trocável (os testes fazem uma cópia falhar no meio).
fn trocar_com(
    plano: &PlanoDaTroca,
    andar: &mut dyn FnMut(&Andamento),
    confirmar: &mut dyn FnMut() -> Result<(), String>,
    copiar: &mut dyn FnMut(&Path, &Path) -> Result<(), String>,
) -> Result<ResultadoDaTroca, String> {
    if let Some(motivo) = &plano.recusa {
        return Err(motivo.clone());
    }
    if !plano.conflitos.is_empty() {
        return Err(format!("A pasta escolhida já tem {}: {}. Nada mudou de lugar.", if plano.conflitos.len() == 1 { "um item com o mesmo nome" } else { "itens com o mesmo nome" }, plano.conflitos.join(", ")));
    }
    let espera = plano.nova.join(PASTA_DA_TROCA);
    // Uma tentativa anterior interrompida deixou cópias aqui: são só cópias, e esta tentativa começa do zero.
    if espera.exists() {
        fs::remove_dir_all(&espera).map_err(|e| format!("Não consegui limpar a pasta {}: {}.", espera.display(), traduzir(&e)))?;
    }

    // 1. Copiar e conferir, na pasta de espera.
    let mut vai = DoQueVai { pastas: Vec::new(), arquivos: Vec::new() };
    let copiado = (|| {
        for item in &plano.itens {
            percorrer(&plano.antiga.join(&item.nome), &espera.join(&item.nome), &item.nome, &mut vai)?;
        }
        fs::create_dir(&espera).map_err(|e| format!("Não consegui criar a pasta de espera em {}: {}.", plano.nova.display(), traduzir(&e)))?;
        esconder(&espera);
        for pasta in &vai.pastas {
            fs::create_dir_all(pasta).map_err(|e| format!("Não consegui criar a pasta {}: {}.", pasta.display(), traduzir(&e)))?;
        }
        let total = vai.arquivos.len();
        for (feitos, (de, para, rotulo)) in vai.arquivos.iter().enumerate() {
            andar(&Andamento { fase: Fase::Levando, arquivo: rotulo, feitos, total });
            copiar(de, para).map_err(|e| format!("Não consegui copiar “{rotulo}”: {e}"))?;
        }
        Ok::<(), String>(())
    })();
    if let Err(e) = copiado {
        let _ = fs::remove_dir_all(&espera);
        return Err(com_ponto(&e) + " Nada saiu da pasta antiga.");
    }

    // 2. Pôr no lugar.
    let mut postos: Vec<&str> = Vec::new();
    for item in &plano.itens {
        if let Err(e) = fs::rename(espera.join(&item.nome), plano.nova.join(&item.nome)) {
            for nome in postos.iter().rev() {
                let _ = fs::rename(plano.nova.join(nome), espera.join(nome));
            }
            let _ = fs::remove_dir_all(&espera);
            return Err(format!("Não consegui pôr “{}” na pasta nova: {}. Nada saiu da pasta antiga.", item.nome, traduzir(&e)));
        }
        postos.push(&item.nome);
    }
    let _ = fs::remove_dir(&espera);

    // 3. Passar a valer.
    if let Err(e) = confirmar() {
        for item in &plano.itens {
            tirar_da_nova(&plano.nova.join(&item.nome));
        }
        return Err(com_ponto(&e) + " Nada saiu da pasta antiga.");
    }

    // 4. Tirar da pasta antiga o que está igual na nova.
    let mut ficaram = Vec::new();
    let total = vai.arquivos.len();
    for (feitos, (de, _, rotulo)) in vai.arquivos.iter().enumerate() {
        andar(&Andamento { fase: Fase::Tirando, arquivo: rotulo, feitos, total });
        let na_nova = plano.nova.join(rotulo);
        let igual = match (ler_com_tentativas(de), ler_com_tentativas(&na_nova)) {
            (Ok(velho), Ok(novo)) => velho == novo,
            _ => false,
        };
        if !igual || remover_com_tentativas(de).is_err() {
            ficaram.push(rotulo.clone());
        }
    }
    for item in &plano.itens {
        if item.tipo != TipoDoItem::Trabalho {
            apagar_se_vazia(&plano.antiga.join(&item.nome));
        }
    }
    Ok(ResultadoDaTroca { ficaram })
}

fn com_ponto(frase: &str) -> String {
    let f = frase.trim_end();
    if f.ends_with(['.', '!', '?']) {
        f.to_string()
    } else {
        format!("{f}.")
    }
}

/// No Windows, a pasta de espera fica escondida no Explorador (o nome com ponto não esconde lá).
fn esconder(_caminho: &Path) {
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStrExt;
        extern "system" {
            fn SetFileAttributesW(nome: *const u16, atributos: u32) -> i32;
        }
        const ESCONDIDO: u32 = 0x2; // FILE_ATTRIBUTE_HIDDEN
        let nome: Vec<u16> = _caminho.as_os_str().encode_wide().chain(std::iter::once(0)).collect();
        unsafe {
            SetFileAttributesW(nome.as_ptr(), ESCONDIDO);
        }
    }
}

/// A pasta dos trabalhos que a pessoa escolheu, guardada em `arquivo` (uma linha), ou nada se ela nunca trocou.
pub fn ler_pasta_escolhida(arquivo: &Path) -> Option<PathBuf> {
    let texto = fs::read_to_string(arquivo).ok()?;
    texto.lines().next().map(str::trim).filter(|l| !l.is_empty()).map(PathBuf::from)
}

/// Guarda a pasta dos trabalhos escolhida (gravada inteira, como toda gravação do Apud).
pub fn gravar_pasta_escolhida(arquivo: &Path, pasta: &Path) -> Result<(), String> {
    let texto = pasta.to_str().ok_or("o nome da pasta tem caracteres que o Apud não consegue guardar")?;
    if let Some(mae) = arquivo.parent() {
        fs::create_dir_all(mae).map_err(|e| format!("não consegui guardar a pasta escolhida: {}", traduzir(&e)))?;
    }
    gravar_atomico(arquivo, format!("{texto}\n").as_bytes()).map_err(|e| format!("não consegui guardar a pasta escolhida: {}", traduzir(&e)))
}

#[cfg(test)]
mod testes {
    use super::*;
    use crate::{Lugares, Mudanca, Pasta, ARQUIVO_DA_BIBLIOTECA, PASTA_DO_APUD};
    use std::cell::Cell;

    /// Uma pasta vazia, só deste teste; sai do disco quando o teste acaba (mesmo se ele falhar).
    struct Temporaria(PathBuf);
    impl std::ops::Deref for Temporaria {
        type Target = PathBuf;
        fn deref(&self) -> &PathBuf {
            &self.0
        }
    }
    impl AsRef<Path> for Temporaria {
        fn as_ref(&self) -> &Path {
            &self.0
        }
    }
    impl AsRef<std::ffi::OsStr> for Temporaria {
        fn as_ref(&self) -> &std::ffi::OsStr {
            self.0.as_os_str()
        }
    }
    impl Drop for Temporaria {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn pasta(nome: &str) -> Temporaria {
        let raiz = std::env::temp_dir().join(format!("apud-troca-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        Temporaria(raiz)
    }

    fn escrever(caminho: &Path, texto: &str) {
        fs::create_dir_all(caminho.parent().unwrap()).unwrap();
        fs::write(caminho, texto).unwrap();
    }

    fn ler(caminho: &Path) -> String {
        fs::read_to_string(caminho).unwrap_or_else(|e| panic!("{}: {e}", caminho.display()))
    }

    /// Todos os arquivos de uma pasta (com as de dentro), com o conteúdo, em ordem.
    fn tudo(pasta: &Path) -> Vec<(String, String)> {
        fn em(base: &Path, dir: &Path, lista: &mut Vec<(String, String)>) {
            for e in fs::read_dir(dir).unwrap().flatten() {
                let caminho = e.path();
                let nome = caminho.strip_prefix(base).unwrap().to_string_lossy().replace('\\', "/");
                if caminho.is_dir() {
                    lista.push((format!("{nome}/"), String::new()));
                    em(base, &caminho, lista);
                } else {
                    lista.push((nome, fs::read_to_string(&caminho).unwrap_or_default()));
                }
            }
        }
        let mut lista = Vec::new();
        em(pasta, pasta, &mut lista);
        lista.sort();
        lista
    }

    /// Uma pasta dos trabalhos de verdade: dois trabalhos (um numa pasta), uma pasta vazia, um PDF solto, e a subpasta
    /// do Apud (feita pelo próprio Apud) com a biblioteca e um modelo.
    fn pasta_dos_trabalhos(nome: &str) -> Temporaria {
        let antiga = pasta(nome);
        let lugares = Lugares::abrir(&antiga);
        assert_eq!(lugares.mudanca, Mudanca::Feita);
        escrever(&antiga.join("Relato.apud"), "relato");
        escrever(&antiga.join("Pesquisa/Artigo.apud"), "artigo");
        escrever(&antiga.join("Pesquisa/Artigo.pdf"), "pdf de dentro");
        fs::create_dir_all(antiga.join("Vazia")).unwrap();
        escrever(&antiga.join("Exportado.pdf"), "pdf solto");
        escrever(&lugares.biblioteca, "biblioteca");
        escrever(&lugares.modelos.join("Univali.apudmodelo"), "modelo");
        escrever(&antiga.join(".Relato.apud.tmp"), "temporário");
        antiga
    }

    fn sem_andar() -> impl FnMut(&Andamento) {
        |_: &Andamento| {}
    }

    #[test]
    fn o_caminho_feliz_leva_tudo_confere_e_tira_da_antiga() {
        let antiga = pasta_dos_trabalhos("feliz");
        let nova = pasta("feliz-nova");
        let antes = tudo(&antiga);
        let plano = planejar_a_troca(&antiga, &nova, None);
        assert!(plano.pode(), "{plano:?}");
        assert_eq!(plano.trabalhos, 2);
        assert_eq!(plano.pastas, 2);
        assert!(plano.arquivos_do_apud);
        assert_eq!(plano.ficam, vec!["Exportado.pdf".to_string()]);
        let nomes: Vec<&str> = plano.itens.iter().map(|i| i.nome.as_str()).collect();
        assert_eq!(nomes, vec![PASTA_DO_APUD, "Pesquisa", "Relato.apud", "Vazia"]);

        let confirmou = Cell::new(0);
        let mut vistos = Vec::new();
        let r = trocar_a_pasta(&plano, &mut |a| vistos.push((a.fase, a.arquivo.to_string())), &mut || {
            confirmou.set(confirmou.get() + 1);
            Ok(())
        })
        .unwrap();
        assert_eq!(r.ficaram, Vec::<String>::new());
        assert_eq!(confirmou.get(), 1);
        assert!(vistos.contains(&(Fase::Levando, "Pesquisa/Artigo.apud".to_string())));
        assert!(vistos.contains(&(Fase::Tirando, "Relato.apud".to_string())));

        // Na nova, tudo o que era da antiga, igual (menos o PDF solto e o temporário, que ficam).
        let esperado: Vec<(String, String)> = antes.into_iter().filter(|(n, _)| n != "Exportado.pdf" && n != ".Relato.apud.tmp").collect();
        assert_eq!(tudo(&nova), esperado);
        // Na antiga, só o que não é do Apud.
        let mut sobrou: Vec<String> = fs::read_dir(&antiga).unwrap().flatten().map(|e| e.file_name().to_string_lossy().into_owned()).collect();
        sobrou.sort();
        assert_eq!(sobrou, vec![".Relato.apud.tmp", "Exportado.pdf"]);
        // A pasta nova abre como pasta dos trabalhos: os trabalhos, a biblioteca e os modelos de antes.
        let lugares = Lugares::abrir(&nova);
        assert_eq!(lugares.pasta_do_apud, Some(nova.join(PASTA_DO_APUD)));
        assert_eq!(ler(&lugares.biblioteca), "biblioteca");
        assert_eq!(ler(&lugares.modelos.join("Univali.apudmodelo")), "modelo");
        let p = Pasta::abrir(&nova).unwrap().com_os_lugares(&lugares);
        let mut trabalhos: Vec<String> = p.listar_sem_ler().unwrap().into_iter().map(|a| a.arquivo).collect();
        trabalhos.sort();
        assert_eq!(trabalhos, vec!["Pesquisa/Artigo.apud", "Relato.apud"]);
        assert_eq!(p.pastas().unwrap(), vec!["Pesquisa", "Vazia"]);
        assert!(!nova.join(PASTA_DA_TROCA).exists());
    }

    #[test]
    fn uma_falha_no_meio_da_copia_nao_tira_nada_da_antiga_nem_deixa_nada_na_nova() {
        let antiga = pasta_dos_trabalhos("falha");
        let nova = pasta("falha-nova");
        let antes = tudo(&antiga);
        let plano = planejar_a_troca(&antiga, &nova, None);
        let mut vez = 0;
        let mut copiar = |de: &Path, para: &Path| {
            vez += 1;
            if vez == 3 {
                return Err("o disco encheu".to_string());
            }
            copiar_e_conferir(de, para)
        };
        let confirmou = Cell::new(false);
        let erro = trocar_com(&plano, &mut sem_andar(), &mut || {
            confirmou.set(true);
            Ok(())
        }, &mut copiar)
        .unwrap_err();
        assert!(erro.contains("o disco encheu") && erro.ends_with("Nada saiu da pasta antiga."), "{erro}");
        assert!(!confirmou.get(), "a pasta nova não pode passar a valer");
        assert_eq!(tudo(&antiga), antes);
        assert_eq!(tudo(&nova), Vec::<(String, String)>::new());
    }

    #[test]
    fn uma_copia_diferente_do_original_conta_como_falha() {
        let antiga = pasta_dos_trabalhos("diferente");
        let nova = pasta("diferente-nova");
        let antes = tudo(&antiga);
        let plano = planejar_a_troca(&antiga, &nova, None);
        // A cópia sai com um byte a menos: a conferência pega.
        let mut copiar = |de: &Path, para: &Path| {
            let mut bytes = fs::read(de).unwrap();
            bytes.pop();
            fs::write(para, &bytes).unwrap();
            if fs::read(para).unwrap() != fs::read(de).unwrap() {
                return Err("a cópia saiu diferente do original".to_string());
            }
            Ok(())
        };
        assert!(trocar_com(&plano, &mut sem_andar(), &mut || Ok(()), &mut copiar).is_err());
        assert_eq!(tudo(&antiga), antes);
        assert_eq!(tudo(&nova), Vec::<(String, String)>::new());
    }

    #[test]
    fn se_a_escolha_nao_grava_as_copias_saem_da_nova_e_a_antiga_continua() {
        let antiga = pasta_dos_trabalhos("confirmar");
        let nova = pasta("confirmar-nova");
        let antes = tudo(&antiga);
        let plano = planejar_a_troca(&antiga, &nova, None);
        let erro = trocar_a_pasta(&plano, &mut sem_andar(), &mut || Err("não consegui guardar a pasta escolhida".into())).unwrap_err();
        assert!(erro.contains("Nada saiu da pasta antiga"), "{erro}");
        assert_eq!(tudo(&antiga), antes);
        assert_eq!(tudo(&nova), Vec::<(String, String)>::new());
    }

    #[test]
    fn um_nome_repetido_na_nova_para_antes_de_copiar_e_diz_quais() {
        let antiga = pasta_dos_trabalhos("repetido");
        let nova = pasta("repetido-nova");
        escrever(&nova.join("relato.apud"), "outro relato");
        escrever(&nova.join("PESQUISA/Outro.apud"), "outro");
        let antes = (tudo(&antiga), tudo(&nova));
        let plano = planejar_a_troca(&antiga, &nova, None);
        assert!(plano.recusa.is_none());
        assert_eq!(plano.conflitos, vec!["Pesquisa".to_string(), "Relato.apud".to_string()]);
        assert!(!plano.pode());
        let erro = trocar_a_pasta(&plano, &mut sem_andar(), &mut || panic!("não pode confirmar")).unwrap_err();
        assert!(erro.contains("Pesquisa, Relato.apud"), "{erro}");
        assert_eq!((tudo(&antiga), tudo(&nova)), antes);
    }

    #[test]
    fn duas_pastas_do_apud_nao_moram_juntas() {
        let antiga = pasta_dos_trabalhos("dois-apuds");
        let nova = pasta("dois-apuds-nova");
        // A pasta nova já foi de outro Apud, com a subpasta dele com outro número.
        let de_la = nova.join(format!("{PASTA_DO_APUD} (2)"));
        escrever(&de_la.join(crate::MARCA_DA_PASTA_DO_APUD), "marca");
        escrever(&de_la.join(ARQUIVO_DA_BIBLIOTECA), "outra biblioteca");
        let plano = planejar_a_troca(&antiga, &nova, None);
        assert_eq!(plano.conflitos, vec![format!("{PASTA_DO_APUD} (2)")]);
    }

    #[test]
    fn a_pasta_nova_vazia_ou_de_trabalhos_serve_e_uma_com_outros_arquivos_nao() {
        let antiga = pasta_dos_trabalhos("aceita");
        // Vazia (o que o sistema põe não conta).
        let vazia = pasta("aceita-vazia");
        escrever(&vazia.join("desktop.ini"), "x");
        assert!(planejar_a_troca(&antiga, &vazia, None).pode());
        // De trabalhos do Apud, sem nomes repetidos.
        let de_trabalhos = pasta("aceita-de-trabalhos");
        escrever(&de_trabalhos.join("Outro trabalho.apud"), "x");
        escrever(&de_trabalhos.join("Exportado antes.pdf"), "x");
        assert!(planejar_a_troca(&antiga, &de_trabalhos, None).pode());
        let com_pasta = pasta("aceita-com-pasta");
        escrever(&com_pasta.join("Disciplina/Fichamento.apud"), "x");
        assert!(planejar_a_troca(&antiga, &com_pasta, None).pode());
        // Com outros arquivos: não serve.
        let outros = pasta("aceita-outros");
        escrever(&outros.join("Fotos/praia.jpg"), "x");
        escrever(&outros.join("planilha.xlsx"), "x");
        let plano = planejar_a_troca(&antiga, &outros, None);
        assert!(plano.recusa.as_deref().unwrap().contains("já tem outros arquivos"));
        // A de sempre (Documentos\Apud) serve mesmo só com PDFs exportados: é para onde se volta.
        assert!(planejar_a_troca(&antiga, &outros, Some(&outros)).pode());
    }

    #[test]
    fn a_mesma_pasta_ou_uma_dentro_da_outra_nao_serve() {
        let antiga = pasta_dos_trabalhos("dentro");
        assert_eq!(planejar_a_troca(&antiga, &antiga, None).recusa.as_deref(), Some("Essa já é a pasta dos trabalhos."));
        assert!(planejar_a_troca(&antiga, &antiga.join("Vazia"), None).recusa.unwrap().contains("dentro da pasta dos trabalhos de agora"));
        assert!(planejar_a_troca(&antiga, antiga.parent().unwrap(), None).recusa.unwrap().contains("fica dentro da pasta escolhida"));
        assert!(planejar_a_troca(&antiga, &antiga.join("não existe"), None).recusa.unwrap().contains("Não consegui abrir"));
    }

    #[test]
    fn um_trabalho_aberto_gravado_antes_da_troca_vai_com_o_texto_novo() {
        // A janela mostrou o plano; antes de a pessoa confirmar, o editor gravou o trabalho aberto.
        let antiga = pasta_dos_trabalhos("aberto");
        let nova = pasta("aberto-nova");
        let plano = planejar_a_troca(&antiga, &nova, None);
        escrever(&antiga.join("Relato.apud"), "relato com a última frase");
        trocar_a_pasta(&plano, &mut sem_andar(), &mut || Ok(())).unwrap();
        assert_eq!(ler(&nova.join("Relato.apud")), "relato com a última frase");
        assert!(!antiga.join("Relato.apud").exists());
        // E a gravação que chegar depois da troca (pelo mesmo nome) vai para a pasta nova.
        let lugares = Lugares::abrir(&nova);
        Pasta::abrir(&nova).unwrap().com_os_lugares(&lugares).salvar("Relato.apud", "relato depois da troca").unwrap();
        assert_eq!(ler(&nova.join("Relato.apud")), "relato depois da troca");
        assert!(!antiga.join("Relato.apud").exists());
    }

    #[test]
    fn um_arquivo_que_mudou_depois_da_copia_nao_sai_da_antiga() {
        // Não acontece com a fila (nenhuma gravação no meio da troca), mas, se acontecer, nada se perde.
        let antiga = pasta_dos_trabalhos("mudou");
        let nova = pasta("mudou-nova");
        let plano = planejar_a_troca(&antiga, &nova, None);
        let r = trocar_a_pasta(&plano, &mut sem_andar(), &mut || {
            fs::write(antiga.join("Relato.apud"), "gravado no meio").unwrap();
            Ok(())
        })
        .unwrap();
        assert_eq!(r.ficaram, vec!["Relato.apud".to_string()]);
        assert_eq!(ler(&antiga.join("Relato.apud")), "gravado no meio");
        assert_eq!(ler(&nova.join("Relato.apud")), "relato");
        assert!(!antiga.join("Pesquisa").exists());
    }

    #[test]
    fn uma_tentativa_interrompida_deixa_so_a_pasta_de_espera_que_a_proxima_limpa() {
        let antiga = pasta_dos_trabalhos("interrompida");
        let nova = pasta("interrompida-nova");
        escrever(&nova.join(PASTA_DA_TROCA).join("Relato.apud"), "cópia velha");
        let plano = planejar_a_troca(&antiga, &nova, None);
        assert!(plano.pode(), "a pasta de espera não conta: {plano:?}");
        trocar_a_pasta(&plano, &mut sem_andar(), &mut || Ok(())).unwrap();
        assert_eq!(ler(&nova.join("Relato.apud")), "relato");
        assert!(!nova.join(PASTA_DA_TROCA).exists());
    }

    #[cfg(unix)]
    #[test]
    fn um_atalho_na_pasta_dos_trabalhos_impede_a_troca() {
        let antiga = pasta_dos_trabalhos("atalho");
        let fora = pasta("atalho-fora");
        escrever(&fora.join("Alheio.apud"), "de fora");
        std::os::unix::fs::symlink(&fora, antiga.join("Atalho")).unwrap();
        let nova = pasta("atalho-nova");
        let plano = planejar_a_troca(&antiga, &nova, None);
        assert!(plano.recusa.unwrap().contains("é um atalho"));
        // Dentro de uma pasta: a troca para antes de copiar, e nada muda.
        fs::remove_file(antiga.join("Atalho")).unwrap();
        std::os::unix::fs::symlink(&fora, antiga.join("Pesquisa/Atalho")).unwrap();
        let antes = tudo(&antiga);
        let plano = planejar_a_troca(&antiga, &nova, None);
        let erro = trocar_a_pasta(&plano, &mut sem_andar(), &mut || Ok(())).unwrap_err();
        assert!(erro.contains("é um atalho"), "{erro}");
        assert_eq!(tudo(&antiga).len(), antes.len());
        assert_eq!(tudo(&nova), Vec::<(String, String)>::new());
        assert_eq!(ler(&fora.join("Alheio.apud")), "de fora");
    }

    #[test]
    fn a_pasta_escolhida_fica_guardada() {
        let dir = pasta("escolhida");
        let arquivo = dir.join("config").join(ARQUIVO_DA_PASTA_ESCOLHIDA);
        assert_eq!(ler_pasta_escolhida(&arquivo), None);
        let nova = Path::new("D:\\Pesquisa\\Meus trabalhos");
        gravar_pasta_escolhida(&arquivo, nova).unwrap();
        assert_eq!(ler_pasta_escolhida(&arquivo), Some(nova.to_path_buf()));
        fs::write(&arquivo, "\n").unwrap();
        assert_eq!(ler_pasta_escolhida(&arquivo), None);
    }

    #[test]
    fn voltar_para_a_pasta_de_antes_funciona() {
        // O roteiro do Windows: trocar para uma pasta nova vazia e voltar para a de antes (que ficou só com o PDF solto).
        let antiga = pasta_dos_trabalhos("voltar");
        let nova = pasta("voltar-nova");
        let ida = planejar_a_troca(&antiga, &nova, Some(&antiga));
        trocar_a_pasta(&ida, &mut sem_andar(), &mut || Ok(())).unwrap();
        let volta = planejar_a_troca(&nova, &antiga, Some(&antiga));
        assert!(volta.pode(), "{volta:?}");
        trocar_a_pasta(&volta, &mut sem_andar(), &mut || Ok(())).unwrap();
        assert_eq!(ler(&antiga.join("Relato.apud")), "relato");
        assert_eq!(ler(&antiga.join(PASTA_DO_APUD).join(ARQUIVO_DA_BIBLIOTECA)), "biblioteca");
        assert_eq!(tudo(&nova), Vec::<(String, String)>::new());
    }
}
