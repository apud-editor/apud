# PDFs de prova

`com-senha.pdf`: uma página de prova (feita pelo Apud, em src/pdf/pdf-de-prova.ts) protegida por
senha com o pypdf (AES-128; a senha é `segredo`). Serve ao teste do "PDF protegido por senha" (src/pdf/ler-obra.test.ts).
Fora esses dois, os PDFs de prova são gerados dentro dos testes. Nenhum artigo de verdade entra no repositório.

`so-proibe-copiar.pdf` é a mesma página, cifrada com o pypdf (AES-128) com a senha de abrir vazia (`user_password=""`,
`owner_password="dono"`, nenhuma permissão): abre sem senha, mas proíbe copiar e imprimir. Serve ao teste de que esse PDF
continua aceito como capa (src/editor/ficha.test.ts, R14a).
