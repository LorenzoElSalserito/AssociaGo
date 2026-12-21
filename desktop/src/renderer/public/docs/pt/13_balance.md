# 13. Relatório de contas

A página **Relatório de contas** calcula as contas de um ano a partir dos movimentos registados na contabilidade.

## 13.1 Lista de relatórios de contas

A tabela mostra **Ano**, **Título**, **Estado** e **Resultado líquido** (a verde se for positivo, a vermelho se for negativo). Clique numa linha para abrir o relatório de contas. O ícone do **caixote do lixo** elimina-o, depois de confirmar com **Eliminar relatório de contas**. Um relatório de contas aprovado é o documento que a assembleia aprovou: para o eliminar, tem também de escrever o respetivo ano na janela de confirmação.

## 13.2 Calcular um relatório de contas

1. Prima **Calcular relatório**.
2. Na janela **Calcular relatório de contas**, introduza o **Ano**.
3. Prima **Calcular**.

O sistema obtém os movimentos de 1 de janeiro a 31 de dezembro, agrupa-os por categoria (os que não têm categoria vão para «Outras receitas» ou «Outras despesas») e cria o relatório de contas «Relatório de contas ANO». O título e as rubricas genéricas são escritos no idioma da interface no momento do cálculo.

> Se já existir um relatório de contas para esse ano, é recalculado e substituído, mesmo que tenha sido aprovado, e volta a um estado não aprovado.

## 13.3 Detalhe

No topo, três caixas: **Total de receitas**, **Total de despesas** e **Resultado líquido**. Por baixo, duas tabelas, **Receitas** e **Despesas**, com uma linha por categoria e o total a negrito (TOTAL DE RECEITAS, TOTAL DE DESPESAS).

> A comparação com o ano anterior é calculada, mas não é mostrada nem na página nem no PDF.

## 13.4 Signatários

Ao abrir, o sistema verifica automaticamente se **Presidente**, **Secretário** e **Tesoureiro** têm um nome em **Definições › Assinaturas** ou nos **Órgãos sociais** (**Definições › Perfil da associação**). Se faltar algum, aparece o aviso **Signatários em falta** seguido dos cargos como códigos em inglês (president, secretary, treasurer).

## 13.5 Aprovação

**Aprovar** passa o relatório de contas para o estado aprovado. Fica desativado enquanto faltar um só dos três signatários; depois da aprovação, desaparece.

> A aprovação não torna o relatório de contas imutável: continua a poder ser eliminado ou recalculado.

## 13.6 PDF

**Transferir PDF** está disponível em qualquer estado, mesmo antes da aprovação, e guarda o ficheiro `bilancio_YEAR.pdf` em formato A4, no idioma da interface (etiquetas, datas e montantes). Contém:
- o nome, a morada, a localidade e o código fiscal da associação;
- o título «RELATÓRIO DE CONTAS ANO» e o período;
- as receitas e as despesas por categoria, com os totais;
- «EXCEDENTE DO EXERCÍCIO» ou «DÉFICE DO EXERCÍCIO», o fundo inicial e o fundo final;
- uma secção «Assinaturas» para Presidente, Secretário e Tesoureiro: imagem da assinatura obtida de **Definições › Assinaturas** (capítulo 16), nome e cargo; sem assinatura guardada, o nome dos Órgãos sociais e uma linha em branco;
- a data e a hora de geração e o número da página.

> O PDF não contém o logótipo nem a data de aprovação.

A cada transferência é calculada uma soma de verificação SHA-256 do PDF. Os primeiros 16 algarismos aparecem junto ao estado depois de sair da página e voltar a abri-la.

> **Nota**: o relatório de contas anual é obrigatório para as entidades do Terceiro Setor italiano (Terzo Settore) e tem de ser aprovado pela assembleia dentro dos prazos legais (normalmente até 30 de abril do ano seguinte).
