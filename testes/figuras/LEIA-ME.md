# Figuras de prova

Gráficos nossos, com dados fictícios, que saem de um programa de cálculo em PDF e em SVG. São os das três provas em LaTeX da etapa 27 (`testes/equacoes/` e `testes/codigo/`).

- `estados.pdf`, `energia.pdf`, `teia.pdf` e `ajuste.pdf`: uma página cada um, com o texto em letras de verdade.
- `energia.svg` e `teia.svg`: os mesmos desenhos em SVG.
- `quatro-paginas.pdf`: os quatro num arquivo só. A página 2 está virada, a 3, recortada, e a 4 tem um link; o arquivo leva um comando e um anexo, que não podem passar para o trabalho.
- `capa-e-figura.apud`: um TCC de exemplo, feito pelas telas do programa (R27o-4), com duas logos na capa, coorientadores, a banca e uma figura "onde couber melhor". Não é regravado: fica na versão 70.
- `figuras-e-tabelas.apud`: o artigo de prova da R27o-7, com três figuras (uma na folha deitada, outra com partes) e duas tabelas, para levar ao fim do trabalho e trazer de volta. Quem o grava é `npx tsx scripts/prova-das-figuras-e-tabelas.ts --gravar`; sem nada, o mesmo programa monta o PDF, o Word e o Markdown nas três formas.
- `duas-listas.apud`: o artigo de prova da R27o-8, com o resumo em três partes, as linhas numeradas desde o título e dois blocos “Lista de referências”, para pedir pela tela uma lista em cada um. Quem o grava é `npx tsx scripts/prova-da-pagina-e-das-listas.ts --gravar`.

Quem os usa: `scripts/prova-de-tabelas.ts`, os testes da figura em PDF e a prova no Windows.
