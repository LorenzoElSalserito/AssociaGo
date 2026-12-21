# 6. Gestão de assembleias

Abra **Assembleias** a partir do grupo **Governação** da barra lateral. Aqui regista as assembleias de sócios, as presenças e as moções, e transfere a ata.

## 6.1 Lista de assembleias

Para cada assembleia, a tabela mostra:
- o título e o tipo;
- a data e a hora;
- o quórum em primeira convocatória (em percentagem);
- o estado.

**Procurar assembleias...** filtra por título. Clique numa linha ou em **Ver detalhes** para abrir a página de detalhe; as outras ações são **Editar** e **Eliminar**.

## 6.2 Criar uma assembleia

Prima **Nova assembleia** e preencha:
- **Título** (obrigatório) e **Descrição**.
- **Data** (obrigatória, com a hora), **Hora de início** e **Hora de fim**.
- **Local**.
- **Tipo**: Ordinária ou Extraordinária.
- **Estado**: Rascunho, Convocada, Em curso, Encerrada ou Cancelada. O estado é alterado à mão, editando a assembleia.
- **Presidente** e **Secretário**: texto livre, não ligado à lista de sócios.
- **Quórum em primeira convocatória (%)** e **Quórum em segunda convocatória (%)**: valores predefinidos 50 e 33.
- **Notas**.

Prima **Criar** (ou **Atualizar** na edição).

## 6.3 Página de detalhe

No topo encontra os botões **Ata** e **Editar** e quatro indicadores:
- **Estado**;
- **Presente**: participantes registados como presentes;
- **Procuração**: participantes registados por procuração;
- **Quórum**: **Atingido** ou **Não atingido**.

O quórum é calculado somando os presentes e as procurações e comparando o total com o número de sócios ativos. É atingido se a percentagem alcançar o limiar da primeira convocatória ou o da segunda: na prática, basta o limiar mais baixo.

Por baixo há três separadores.

### Participantes
Prima **Registar presença** e indique:
- **Selecionar sócio** (obrigatório);
- **Tipo de participação**: Presente, Procuração ou Ausente;
- **Função**: Sócio, Presidente, Secretário ou Escrutinador;
- **Procurador**: aparece apenas com o tipo Procuração; escolha o sócio que recebe a procuração;
- **Notas**.

A hora do registo é guardada automaticamente. A tabela mostra o nome do sócio, o tipo de participação, a função e o procurador. Com **Editar** (ícone do lápis) altera o sócio, o tipo, a função, o procurador e as notas; com **Eliminar** remove o registo.

> Os presentes e as procurações determinam o quórum e o número máximo de votos que pode registar em cada moção: atualize as presenças antes de registar as votações.

### Moções
Prima **Adicionar moção** e preencha:
- **Título** (obrigatório) e **Descrição**;
- **Tipo de votação**: Maioria simples, Maioria qualificada, Unanimidade ou Consultiva;
- **Número de ordem**;
- **Prevista (na ordem de trabalhos)**;
- **Notas**.

Prima **Guardar moção**. A tabela, ordenada pelo número de ordem, mostra o tipo de votação, os votos e o **Resultado**. As ações são **Registar votação**, **Editar** (todos os campos da moção) e **Eliminar**.

**Registar votação** abre uma janela com **A favor**, **Contra** e **Abstenções**. À medida que escreve, vê os votos expressos face aos votantes com direito (presentes + procurações) e o resultado calculado. Os números têm de ser inteiros e não negativos, e o total não pode ultrapassar os presentes mais as procurações; sem presentes nem procurações, a votação não pode ser registada. Prima **Guardar votação**; **Limpar votação** repõe a moção em **Pendente**.

O programa calcula o resultado a partir do tipo de votação:
- **Maioria simples**: aprovada se os votos a favor superarem os votos contra (em caso de empate, é rejeitada);
- **Maioria qualificada**: aprovada com pelo menos 2/3 de votos a favor sobre os votos expressos, abstenções incluídas;
- **Unanimidade**: aprovada se não houver votos contra e houver pelo menos um a favor;
- **Consultiva**: sem resultado vinculativo; a moção aparece como **Tomada nota**.

Se alterar o tipo de votação de uma moção já votada, o resultado é recalculado com os votos registados.

### Documentos
Prima **Adicionar documento** e indique **Nome do documento** (obrigatório), **Tipo de documento** (Ata, Convocatória, Anexo, Orçamento), **Descrição** e **Documento obrigatório**.

> O campo **Ficheiro** está desativado: o carregamento de ficheiros ainda não está disponível, por isso apenas o nome do documento é registado.

## 6.4 Ata

**Ata** transfere um PDF em formato A4, no idioma da interface, com:
- o título, o tipo, a data, o local, o presidente e o secretário da assembleia;
- o quórum em primeira e em segunda convocatória e se foi atingido;
- os nomes dos presentes e dos que participam por procuração, com quem recebeu a procuração;
- para cada moção, por ordem: tipo de votação, votos a favor, contra e abstenções, resultado (Aprovada, Rejeitada, Tomada nota ou A aguardar votação) e a eventual deliberação;
- as assinaturas do presidente e do secretário.

As moções longas continuam nas páginas seguintes. Para as assinaturas, aplica-se o que o capítulo 16 descreve: a imagem de **Definições › Assinaturas** só aparece se o nome introduzido na assembleia coincidir com o da assinatura guardada; caso contrário, fica a linha em branco para assinar à mão.
