# Plano da etapa 1 da v2 (mecanismo novo por dentro), aprovado em 24/11/2026

Critério de pronto: a prova (ABNT e APA) e os dois artigos de teste saem com o mesmo PDF e a mesma lista de referências da v1, e o que a pessoa vê e faz continua igual. Todas as partes no Opus.

## Decisões do Francisco (24/11/2026)
- Os modelos que vêm no Apud (Em branco, ABNT, APA) ficam escritos em **texto, como os perfis**, organizados por elemento (`== Títulos › Nível 1 ==`), com comentários; o Apud converte para o JSON que vai no .apud.
- Plano e divisão em 4 partes aprovados.

## A árvore de elementos
Página (papel, margens) › Número da página · Texto (raiz da aparência) › Parágrafo, Títulos (opções reservadas: numerar, maiúsculas, página nova, desligadas) › Nível 1 (› Título sem número, › Título repetido no começo do texto) … Nível 5, Listas, Citação longa, Nota de rodapé, Ilustrações (› Figura, Tabela, Identificação, Fonte e nota), Lista de referências · Abertura (ordem) › Capa, Folha de rosto, Página de título, Dedicatória, Epígrafe, Agradecimentos, Resumo (com Palavras-chave), Sumário, Guardados para depois (errata, ficha, folha de aprovação, listas, glossário, apêndice, anexo, índice) · Citações e referências (as regras de hoje, com os mesmos nomes, até a etapa 5).

Cada elemento: Aparência, Montagem, Opções.

Herança: junta os modelos (Em branco, por cima a norma, por cima as escolhas do trabalho); para cada bloco vale a exceção do bloco ("só este", etapa 2), senão o elemento, senão o de cima. "Igual ao nível 1" vira herança (Título sem número fica sob o Nível 1). Maiúsculas: o modelo diz como o título é; a opção diz se o Apud pode mexer no texto da pessoa (desligada na etapa 1); os rótulos do Apud (RESUMO) seguem em maiúsculas.

## As regras dos perfis no modelo novo
O que tem efeito hoje continua com o mesmo efeito; o que não tem continua sem. Quatro destinos: propriedade do elemento; opção reservada desligada (página nova, maiúsculas, numeração); "o que a norma diz" (informativa); Citações e referências (mesmos nomes). Origem, situação e comentários vão junto; revisão sobe (ABNT 10, APA 9). Valores padrão que estavam no código viram valores do Em branco. Garantias: teste regra por regra e gabarito do código Typst da v1 (prova ABNT/APA, 2 artigos, 3 trabalhos extras), que o conversor novo precisa repetir letra por letra.

Em branco: Times New Roman 12, simples, à esquerda, sem recuo; títulos em negrito sem número; capa, folha de rosto, página de título e resumos desligados; margens de 2,5 cm; número da página no canto superior direito. Ainda não aparece no app (etapa 4).

## Formato do .apud (versão 5)
JSON legível; mesma gravação segura em Rust. Leva a cópia inteira do modelo (cada valor diz de que modelo veio), as escolhas do trabalho como camada separada (por modelo, para a troca ABNT ↔ APA guardar as escolhas de cada norma) e o documento. Arquivos das versões 1 a 4 (v1) são recusados sem alteração, com mensagem clara; o código de conversão sai. Campo opcional de exceções nos blocos já reservado para o "só este".

## Partes (um PR cada, Opus)
1. **1a. Base da árvore:** gabarito do código Typst da v1; árvore de elementos; leitura e conferência do arquivo de modelo; as duas heranças; Em branco. O app não muda.
2. **1b. ABNT e APA como modelos:** modelos a partir dos perfis, tabela completa de correspondência e teste regra por regra; exemplo de modelo de faculdade; regras de citação saindo do modelo iguais às do perfil.
3. **1c. Conversor lendo a árvore:** sem ramos ABNT/APA nem nomes duplos; o app passa a usar os modelos; código Typst igual ao da v1.
4. **1d. Formato novo e limpeza:** .apud versão 5; saem os perfis antigos; conferir-perfis vira conferir-modelos; documentos e prompt da etapa 2.

Fica igual: motor de citações e CSL (dois pontos de preparar.ts ainda perguntam "é ABNT?"; ficam para a etapa 5).
