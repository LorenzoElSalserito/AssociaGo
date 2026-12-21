# 11. Certificados

A página **Certificados** tem dois separadores: **Modelos** e **Emitidos**. No topo encontra os botões **Novo modelo** e **Emitir certificado**.

## 11.1 Modelos

Para cada modelo, a tabela mostra o nome, o tipo, a paginação (orientação / tamanho) e o estado **Ativo** ou **Inativo**. As ações são o ícone do **lápis** (editar) e o ícone do **caixote do lixo** (eliminar, depois de confirmar com **Eliminar modelo**).

> Se o modelo já tiver sido usado para emitir certificados, a eliminação falha e aparece uma mensagem de erro da base de dados. Não existe um aviso específico.

## 11.2 Criar um modelo

Prima **Novo modelo**. À esquerda há quatro separadores, à direita a **Pré-visualização**.

### Geral
- **Nome** (obrigatório: sem nome, **Criar** fica desativado). Torna-se também o título do certificado.
- **Tipo**: Participação, Frequência, Formação, Inscrição ou Personalizado.
- **Ativo**: interruptor.
- **Assiduidade mínima (%)**: opcional. Nos certificados emitidos para uma atividade, só os recebem os participantes que assistiram a pelo menos esta parte das sessões registadas em **Presenças** (capítulo 14); contam as marcações de presença e de atraso. Vazio significa sem mínimo.

> O estado **Ativo** é apenas informativo: os modelos inativos também aparecem na emissão e podem ser usados.

### Texto
Escreva o texto em **Modelo do texto**, com os mesmos botões de formatação das mensagens. **Inserir campo** acrescenta um campo dinâmico na posição do cursor:

| Campo | Substituído por |
|-------|----------------------|
| `{{firstName}}`, `{{lastName}}` | nome próprio e apelido do destinatário |
| `{{fiscalCode}}` | código fiscal do destinatário |
| `{{associationName}}` | nome da associação |
| `{{date}}` | data de emissão |
| `{{activityName}}`, `{{activityCategory}}` | nome e categoria da atividade (apenas na emissão a partir de uma atividade) |
| `{{eventName}}`, `{{eventType}}` | nome e tipo do evento, como código interno (apenas na emissão a partir de um evento) |

Os campos de atividade e de evento ficam como texto literal se o certificado não for emitido a partir de uma atividade ou de um evento. No PDF, o texto torna-se texto simples: os títulos, o negrito e as listas não são mantidos.

### Paginação
- **Orientação**: **Horizontal** ou **Vertical**.
- **Tamanho do papel**: A4, A3 ou Carta.

> O tamanho do papel é guardado, mas não é usado: o PDF é sempre A4, na orientação escolhida.

### Signatários
Assinale os **Cargos signatários**: Presidente (pré-selecionado), Secretário, Tesoureiro. No PDF, cada cargo tem um bloco de assinatura com a imagem, o nome e o cargo obtidos de **Definições › Assinaturas** (capítulo 16); se não houver nenhuma assinatura guardada para um cargo, aparece o nome dos **Órgãos sociais** (**Definições › Perfil da associação**) por cima de uma linha em branco.

### Pré-visualização
Mostra o título, o texto com dados de exemplo (p. ex. «Mario Rossi») e uma linha de assinatura para cada cargo assinalado. Segue a orientação escolhida.

Prima **Criar** (ou **Guardar** na edição).

## 11.3 Emitir certificados

Prima **Emitir certificado** e escolha o **Modelo**.

### A um sócio
1. Em **Sócio**, escolha um nome da lista de sócios da associação.
2. Prima **Emitir**.

### A todos os participantes
Em **Ou emita em lote para todos os participantes:**
- escolha uma **Atividade** e prima **Emissão em lote para a atividade**: os participantes ativos inscritos como sócios recebem o certificado;
- ou escolha um **Evento** e prima **Emissão em lote para o evento**: os participantes inscritos como sócios recebem o certificado; os convidados são ignorados.

Os botões só aparecem depois de escolher um modelo e uma atividade ou um evento. Também pode emitir em lote a partir do separador **Certificados** de uma atividade (capítulo 3).

Se o modelo tiver uma assiduidade mínima, ao escolher a atividade aparece um resumo: quantos participantes a atingem e quem ficaria sem certificado, com a respetiva percentagem. A emissão em lote ignora quem não a atinge.

> Não há verificação de duplicados: se repetir a emissão, cada destinatário recebe um novo certificado.

Cada certificado recebe um número sequencial no formato **CERT-ANO-NNNN**. O texto e o título ficam fixados no momento da emissão: alterar o modelo depois não altera os certificados já emitidos. As assinaturas, pelo contrário, são lidas a cada transferência, de acordo com os cargos do modelo.

## 11.4 Certificados emitidos e PDF

O separador **Emitidos** (com o contador) lista **Certificado** (número), **Destinatário** (nome do sócio) e **Emitido em**. O ícone de **transferência** transfere o PDF (A4, com número e data no idioma da interface), que contém:
- o título (nome do modelo), o número e a data de emissão;
- o texto com os dados preenchidos;
- um bloco de assinatura para cada cargo signatário (imagem, nome e cargo);
- um código QR no canto inferior direito com o número, a associação, a data e o código de verificação;
- o **Código de verificação** no canto inferior esquerdo; se o certificado tiver sido revogado ou substituído, por baixo do número aparece um aviso a vermelho com a data e o motivo, ou com o número do novo certificado.

> A cada transferência é calculada e guardada uma soma de verificação SHA-256 do PDF, mas esta não é impressa no documento nem mostrada na interface.

A coluna **Estado** indica se o certificado está **Válido**, **Revogado** ou **Substituído**. O número do certificado é uma ligação: abre a ficha com título, destinatário, data, estado e **Código de verificação**.

## 11.5 Revogar ou substituir um certificado

Um certificado emitido por engano não se elimina: revoga-se ou substitui-se, e fica no registo com o motivo.

1. No separador **Emitidos**, abra o certificado a partir do número.
2. Escreva o **Motivo da revogação ou substituição** (obrigatório: sem motivo os botões ficam desativados).
3. Prima **Revogar** para o retirar, ou **Substituir** para o retirar e emitir logo um novo, com um novo número, a partir do mesmo modelo e para a mesma pessoa. Confirme.

O novo certificado usa o texto atual do modelo: corrija primeiro o modelo se o erro estava lá. Um certificado revogado ou substituído já não pode ser revogado nem substituído.

## 11.6 Verificar um certificado

No separador **Emitidos**, o quadro **Verificar um certificado** verifica um certificado que lhe é apresentado. Introduza o **Número** e o **Código de verificação** impressos no documento (também estão no código QR) e prima **Verificar**. A resposta indica se o certificado é válido, em nome de quem está e que associação o emitiu, ou se foi revogado (com data e motivo) ou substituído (com o número do novo).

> A resposta mostra os dados registados pela associação: compare-os com o documento. Se forem diferentes, o documento foi alterado. Os certificados emitidos com versões anteriores da aplicação recebem o código na primeira transferência do PDF.
