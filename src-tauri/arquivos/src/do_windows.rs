//! O que o Apud conversa com o Windows (R9d): o "Mostrar na pasta" (o Explorador com o arquivo escolhido, W26) e o
//! trabalho aberto com dois cliques no Explorador (W25). Tudo aqui é conta pura ou leitura simples, para ser testado
//! sem o Windows; quem chama o Explorador e recebe os argumentos do programa é o src-tauri/src/lib.rs.

use crate::{nome_valido_com, traduzir, Pasta, EXTENSAO, TAMANHO_MAXIMO_DO_ARQUIVO_PARA_ABRIR};
use std::fs;
use std::path::{Component, Path, PathBuf};

/// A linha de comando que o Explorador recebe para abrir a pasta do arquivo com ele já escolhido (W26):
/// `/select,"C:\pasta\o arquivo.apud"`.
///
/// **A causa do W26.** O Explorador não lê a linha de comando como os outros programas: ele separa as opções por
/// vírgula e só reconhece o `/select` se a linha *começar* por ele. Até a R9d, o Apud passava `/select,<caminho>` como
/// um argumento só, e o Rust, como manda a regra do Windows, punha esse argumento inteiro entre aspas sempre que ele tinha
/// um espaço: `"/select,C:\…\Roteiro Claude artigo em ABNT.apud"`. Com as aspas na frente, o Explorador não reconhece o
/// `/select`, não acha nada e abre a pasta de sempre (Documentos). Como quase todo trabalho tem espaço no nome, quase
/// nunca funcionava; e a vírgula ("AQUI NA RUA, NÃO.apud") quebraria o caminho mesmo sem espaço.
///
/// Agora a linha vai pronta, sem passar pela regra das aspas do Rust (`raw_arg`): o `/select,` fora das aspas e só o
/// caminho entre aspas. Dentro das aspas, o espaço, a vírgula, o acento, o colchete e o parêntese valem como letras.
/// O nome de um arquivo do Windows não pode ter aspas, então não há o que escapar. O caminho vai com a barra do
/// Windows e sem o prefixo `\\?\` (que o Explorador não entende).
pub fn linha_do_explorador(alvo: &Path) -> String {
    format!("/select,\"{}\"", caminho_para_o_explorador(alvo))
}

/// O caminho como o Explorador entende: com `\` e sem o prefixo de caminho longo (`\\?\C:\…` vira `C:\…`, e
/// `\\?\UNC\servidor\…` vira `\\servidor\…`). As aspas, que não existem num nome do Windows, saem.
pub fn caminho_para_o_explorador(alvo: &Path) -> String {
    let texto = alvo.to_string_lossy().replace('/', "\\");
    let texto = if let Some(resto) = texto.strip_prefix("\\\\?\\UNC\\") {
        format!("\\\\{resto}")
    } else if let Some(resto) = texto.strip_prefix("\\\\?\\") {
        resto.to_string()
    } else {
        texto
    };
    texto.replace('"', "")
}

/// O trabalho que o Windows pediu para abrir (W25): com dois cliques num .apud, o Explorador abre o Apud com o caminho
/// do arquivo (`Apud.exe "C:\…\Trabalho.apud"`). `argumentos` é a linha inteira, com o programa na frente (como
/// `std::env::args` e o plugin single-instance a dão). Vale o primeiro argumento que termina em .apud e não é uma opção;
/// um caminho relativo se junta a `pasta_atual` (a pasta de onde o programa foi chamado).
pub fn trabalho_pedido(argumentos: &[String], pasta_atual: Option<&Path>) -> Option<PathBuf> {
    let arg = argumentos.iter().skip(1).find(|a| !a.starts_with('-') && a.to_lowercase().ends_with(EXTENSAO))?;
    let caminho = PathBuf::from(arg);
    if caminho.is_absolute() {
        return Some(caminho);
    }
    Some(match pasta_atual {
        Some(p) => p.join(caminho),
        None => caminho,
    })
}

impl Pasta {
    /// Se o arquivo do `caminho` é um trabalho desta pasta, o nome dele como a lista o conhece ("Trabalho.apud" ou
    /// "Pasta/Trabalho.apud"); senão (outra pasta do computador, a subpasta do Apud, mais de um nível, outra extensão),
    /// nada. O arquivo precisa existir: os dois caminhos são comparados depois de resolvidos pelo sistema (a mesma letra
    /// maiúscula ou minúscula, os atalhos de pasta), para "C:\Users\Ana\Documents\Apud\x.apud" e "c:\users\ana\documents\
    /// apud\X.apud" serem o mesmo arquivo.
    pub fn trabalho_do_caminho(&self, caminho: &Path) -> Option<String> {
        let raiz = fs::canonicalize(self.raiz()).ok()?;
        let arquivo = fs::canonicalize(caminho).ok()?;
        if !arquivo.is_file() {
            return None;
        }
        let partes: Vec<String> = arquivo
            .strip_prefix(&raiz)
            .ok()?
            .components()
            .map(|c| match c {
                Component::Normal(n) => Some(n.to_string_lossy().into_owned()),
                _ => None,
            })
            .collect::<Option<Vec<_>>>()?;
        let nome = match partes.as_slice() {
            [nome] => nome.clone(),
            [pasta, nome] => {
                self.pasta_aceita(pasta).ok()?;
                format!("{pasta}/{nome}")
            }
            _ => return None,
        };
        nome_valido_com(partes.last()?, EXTENSAO).ok()?;
        Some(nome)
    }
}

/// Lê um .apud de fora da pasta dos trabalhos (W25: o que veio por e-mail e está em Downloads), para a interface
/// conferir e fazer a cópia na pasta dos trabalhos. Confere a extensão, o tamanho e se é texto; não muda o arquivo.
pub fn ler_trabalho_de_fora(caminho: &Path) -> Result<String, String> {
    let nome = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    if !nome.to_lowercase().ends_with(EXTENSAO) {
        return Err(format!("“{nome}” não é um trabalho do Apud ({EXTENSAO})"));
    }
    let tamanho = fs::metadata(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?.len();
    if tamanho > TAMANHO_MAXIMO_DO_ARQUIVO_PARA_ABRIR {
        return Err(format!("“{nome}” é grande demais para ser um trabalho do Apud"));
    }
    let bytes = fs::read(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?;
    String::from_utf8(bytes).map_err(|_| format!("“{nome}” não é texto: o arquivo está estragado"))
}

#[cfg(test)]
mod testes {
    use super::*;
    use crate::Lugares;

    fn pasta_temporaria(nome: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("apud-do-windows-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    /// W26: os nomes de verdade do Francisco (espaço, vírgula, acento, colchete, parêntese), na raiz e numa subpasta.
    /// Antes, o argumento ia inteiro entre aspas ("/select,C:\…"), e o Explorador abria Documentos.
    #[test]
    fn a_linha_do_explorador_poe_so_o_caminho_entre_aspas() {
        let casos = [
            (r"C:\Users\Ana\Documents\Apud\Roteiro Claude artigo em ABNT.apud", r#"/select,"C:\Users\Ana\Documents\Apud\Roteiro Claude artigo em ABNT.apud""#),
            (r"C:\Users\Ana\Documents\Apud\AQUI NA RUA, NÃO.apud", r#"/select,"C:\Users\Ana\Documents\Apud\AQUI NA RUA, NÃO.apud""#),
            (r"C:\Users\Ana\Documents\Apud\ARTIGOS\[Artigo] Aqui Na Rua, Não.apud", r#"/select,"C:\Users\Ana\Documents\Apud\ARTIGOS\[Artigo] Aqui Na Rua, Não.apud""#),
            (
                r"C:\Users\Ana\Documents\Apud\Estudo de caso Projeto Terapêutico Singular da usuária M.B.S.apud",
                r#"/select,"C:\Users\Ana\Documents\Apud\Estudo de caso Projeto Terapêutico Singular da usuária M.B.S.apud""#,
            ),
            (r"C:\Users\Ana\Downloads\Relatório (versão final).pdf", r#"/select,"C:\Users\Ana\Downloads\Relatório (versão final).pdf""#),
            (r"C:\SemEspaco\Trabalho.apud", r#"/select,"C:\SemEspaco\Trabalho.apud""#),
        ];
        for (caminho, esperado) in casos {
            let linha = linha_do_explorador(Path::new(caminho));
            assert_eq!(linha, esperado);
            // O "/select," vem primeiro, fora das aspas: é o que o Explorador precisa para escolher o arquivo.
            assert!(linha.starts_with("/select,\""), "{linha}");
            // Só um par de aspas, em volta do caminho inteiro: a vírgula do nome fica dentro delas.
            assert_eq!(linha.matches('"').count(), 2, "{linha}");
        }
    }

    #[test]
    fn o_caminho_vai_com_a_barra_do_windows_e_sem_o_prefixo_longo() {
        assert_eq!(caminho_para_o_explorador(Path::new(r"\\?\C:\Users\Ana\Trabalho, final.apud")), r"C:\Users\Ana\Trabalho, final.apud");
        assert_eq!(caminho_para_o_explorador(Path::new(r"\\?\UNC\servidor\pasta\Trabalho.apud")), r"\\servidor\pasta\Trabalho.apud");
        assert_eq!(caminho_para_o_explorador(Path::new("C:/Users/Ana/Apud/ARTIGOS/Trabalho.apud")), r"C:\Users\Ana\Apud\ARTIGOS\Trabalho.apud");
        assert_eq!(caminho_para_o_explorador(Path::new(r"\\servidor\pasta\Trabalho.apud")), r"\\servidor\pasta\Trabalho.apud");
    }

    /// W25: o Explorador abre o Apud com o caminho do arquivo depois do programa.
    #[test]
    fn o_trabalho_pedido_e_o_primeiro_apud_dos_argumentos() {
        let a = |v: &[&str]| v.iter().map(|s| s.to_string()).collect::<Vec<_>>();
        let absoluto = if cfg!(windows) { r"C:\Users\Ana\Downloads\AQUI NA RUA, NÃO.apud" } else { "/home/ana/Downloads/AQUI NA RUA, NÃO.apud" };
        assert_eq!(trabalho_pedido(&a(&["Apud.exe", absoluto]), None), Some(PathBuf::from(absoluto)));
        // Maiúsculas na extensão contam; a opção e o próprio programa (mesmo que termine em .apud), não.
        assert_eq!(trabalho_pedido(&a(&["C:\\x\\Apud.exe", "--flag", "Trabalho.APUD"]), Some(Path::new("/pasta"))), Some(Path::new("/pasta").join("Trabalho.APUD")));
        assert_eq!(trabalho_pedido(&a(&["o.apud"]), None), None);
        assert_eq!(trabalho_pedido(&a(&["Apud.exe"]), None), None);
        assert_eq!(trabalho_pedido(&a(&["Apud.exe", "Relatório.pdf"]), None), None);
        assert_eq!(trabalho_pedido(&a(&["Apud.exe", "-x.apud", "b.apud"]), None), Some(PathBuf::from("b.apud")));
    }

    #[test]
    fn o_trabalho_do_caminho_so_vale_dentro_da_pasta_dos_trabalhos() {
        let base = pasta_temporaria("caminho");
        let raiz = base.join("Apud");
        let pasta = Pasta::abrir(&raiz).unwrap();
        let lugares = Lugares::abrir(&raiz);
        let pasta = pasta.com_os_lugares(&lugares);
        fs::create_dir_all(raiz.join("ARTIGOS")).unwrap();
        fs::create_dir_all(raiz.join("ARTIGOS").join("Mais fundo")).unwrap();
        fs::write(raiz.join("AQUI NA RUA, NÃO.apud"), "{}").unwrap();
        fs::write(raiz.join("ARTIGOS").join("[Artigo] Aqui Na Rua, Não.apud"), "{}").unwrap();
        fs::write(raiz.join("ARTIGOS").join("Mais fundo").join("Fundo.apud"), "{}").unwrap();
        fs::write(raiz.join("Nota.txt"), "x").unwrap();
        fs::create_dir_all(base.join("Downloads")).unwrap();
        fs::write(base.join("Downloads").join("Recebido.apud"), "{}").unwrap();

        assert_eq!(pasta.trabalho_do_caminho(&raiz.join("AQUI NA RUA, NÃO.apud")).as_deref(), Some("AQUI NA RUA, NÃO.apud"));
        assert_eq!(pasta.trabalho_do_caminho(&raiz.join("ARTIGOS").join("[Artigo] Aqui Na Rua, Não.apud")).as_deref(), Some("ARTIGOS/[Artigo] Aqui Na Rua, Não.apud"));
        // O mesmo arquivo por um caminho com "." e ".." é o mesmo trabalho.
        assert_eq!(pasta.trabalho_do_caminho(&raiz.join("ARTIGOS").join("..").join(".").join("AQUI NA RUA, NÃO.apud")).as_deref(), Some("AQUI NA RUA, NÃO.apud"));
        // Fora: outra pasta do computador, dois níveis, outra extensão, um arquivo que não existe.
        assert_eq!(pasta.trabalho_do_caminho(&base.join("Downloads").join("Recebido.apud")), None);
        assert_eq!(pasta.trabalho_do_caminho(&raiz.join("ARTIGOS").join("Mais fundo").join("Fundo.apud")), None);
        assert_eq!(pasta.trabalho_do_caminho(&raiz.join("Nota.txt")), None);
        assert_eq!(pasta.trabalho_do_caminho(&raiz.join("Sumiu.apud")), None);
        // A subpasta do Apud (as cópias de segurança, por exemplo) não é uma pasta de trabalhos.
        if let Some(do_apud) = lugares.pasta_do_apud.as_ref() {
            fs::create_dir_all(do_apud).unwrap();
            fs::write(do_apud.join("Copia.apud"), "{}").unwrap();
            assert_eq!(pasta.trabalho_do_caminho(&do_apud.join("Copia.apud")), None);
        }
        let _ = fs::remove_dir_all(&base);
    }

    #[test]
    fn le_o_trabalho_de_fora_sem_mudar_nada() {
        let base = pasta_temporaria("de-fora");
        let arquivo = base.join("Recebido de um colega.apud");
        fs::write(&arquivo, "{\"versao\":1}").unwrap();
        assert_eq!(ler_trabalho_de_fora(&arquivo).as_deref(), Ok("{\"versao\":1}"));
        assert_eq!(fs::read_to_string(&arquivo).unwrap(), "{\"versao\":1}");
        let pdf = base.join("Relatório.pdf");
        fs::write(&pdf, "x").unwrap();
        assert!(ler_trabalho_de_fora(&pdf).unwrap_err().contains("não é um trabalho do Apud"));
        let binario = base.join("Estragado.apud");
        fs::write(&binario, [0xff, 0xfe, 0x00]).unwrap();
        assert!(ler_trabalho_de_fora(&binario).unwrap_err().contains("estragado"));
        assert!(ler_trabalho_de_fora(&base.join("Sumiu.apud")).unwrap_err().contains("não consegui abrir"));
        let _ = fs::remove_dir_all(&base);
    }
}
