# 18. Conformidade e auditoria

As ferramentas de conformidade hoje disponíveis estão no separador **Definições › Dados da associação**: as sedes, os documentos institucionais e os prazos da associação, e o registo de pedidos sobre dados pessoais.

**Registo de auditoria.** O AssociaGo regista automaticamente cada **criação**, **alteração** e **eliminação** dos dados principais: sócios e inscrições, movimentos e faturas, atividades, eventos e participantes, assembleias e moções, inventário e empréstimos, voluntários, turnos e reembolsos, códigos de desconto, orçamentos, relatórios de contas, certificados, comunicações, perfil da associação, assinaturas e definições da base de dados.

Para o consultar, abra **Definições › Registo de auditoria**. A tabela, a partir da entrada mais recente, mostra:
- **Data e hora** da operação;
- **Área** (por exemplo Sócios, Finanças, Eventos);
- **Ação**: Criado, Atualizado ou Eliminado;
- **Registo**: o tipo de dado e o respetivo número de identificação;
- **Detalhes**: nas alterações, os nomes dos campos alterados.

Pode filtrar por **Área**, **Ação** e intervalo de datas (**De**, **Até**); **Limpar filtros** volta à lista completa. As entradas estão divididas em páginas de 25.

O que **não** é registado:
- os valores dos campos, nem antes nem depois da alteração: apenas os nomes;
- palavras-passe, códigos de acesso, credenciais da base de dados, imagens do logótipo e das assinaturas;
- quem executou a operação: o acesso é por associação, não por utilizador individual.

> Cada associação vê apenas o seu próprio registo. O registo não pode ser editado a partir da aplicação e é eliminado juntamente com a associação.

**Documentos exportados.** Cada PDF e Excel produzido pela aplicação (cartões de sócio, recibos, relatórios financeiros, listas, relatórios, atas, certificados, contas anuais, livro de sócios) recebe um número no formato **ANO-NNNNNN**. No rodapé de cada PDF estão os dados da associação, o número de página, o aviso para verificar o documento e, à direita, o número e a data e hora de geração; nos ficheiros Excel os mesmos dados estão na folha **Aviso**. O nome do ficheiro indica o tipo, o detalhe, a data e a hora, por exemplo *recibo_42_20261212_213005.pdf*.

Por baixo do registo de auditoria, **Documentos exportados** lista os documentos do mais recente para o mais antigo com **Número**, **Tipo**, **Nome do ficheiro** e **Gerado em**. Em **Verificar um ficheiro**, escolha um PDF, Excel ou CSV: a aplicação calcula a sua impressão digital (SHA-256) e compara-a com as registadas. Se o ficheiro for idêntico a um documento exportado pela associação, vê o número, o tipo e a data; se tiver sido alterado, mesmo que pouco, não é reconhecido. O ficheiro fica no computador e não é enviado a ninguém.

## 18.1 Sedes

Preencha a linha no topo e prima **Adicionar**:
- tipo: **Sede social**, **Sede operacional** ou **Local do projeto**;
- **Nome**, **Morada**, **Localidade** e província (**Prov.**).

A tabela mostra **Tipo**, **Nome**, **Morada** e **Contactos**. O caixote do lixo elimina a sede.

> A coluna **Contactos** fica vazia: o formulário não tem campos para o telefone e o email da sede.

## 18.2 Documentos

Para arquivar os estatutos, o regulamento e outros atos:
1. escolha o tipo: **Estatutos**, **Regulamento** ou **Anexo**;
2. introduza um **Título**;
3. selecione o ficheiro e prima **Carregar**.

O ficheiro é copiado para a pasta de dados do AssociaGo. A tabela mostra **Tipo**, **Título** e, na coluna **Ficheiro**, o caminho onde está guardado. O caixote do lixo elimina a linha e também o ficheiro copiado.

> Não é possível abrir nem transferir o documento a partir da aplicação: para o consultar, abra o ficheiro a partir do caminho indicado.

## 18.3 Prazos

Para acompanhar obrigações como renovações de seguros, declarações fiscais ou assembleias obrigatórias:
- **Título** e data-limite;
- categoria: **Fiscal**, **Jurídico**, **Governação**, **Seguros** ou **Outro**;
- um campo numérico, predefinido em 30: os dias de antecedência do aviso.

Prima **Adicionar**. A tabela mostra **Título**, **Data-limite**, **Categoria** e **Estado**. Quando a obrigação estiver cumprida, prima **Marcar como concluído**: o prazo passa a concluído e o botão desaparece. O caixote do lixo elimina-o.

> Os prazos são um lembrete a verificar à mão. Os dias de antecedência são guardados, mas a aplicação não envia alertas nem notificações, não assinala os prazos ultrapassados e não volta a criar os recorrentes.

> As eliminações neste separador (sedes, documentos, prazos) pedem sempre confirmação, indicando a linha que está a eliminar, e não podem ser anuladas.

## 18.4 Pedidos sobre dados pessoais

Quando uma pessoa pede para ver, corrigir, apagar, limitar ou receber os seus dados, ou se opõe à sua utilização, registe o pedido no fim do separador **Definições › Dados da associação**, no quadro **Pedidos sobre dados pessoais**:
- **Pessoa**: quem fez o pedido;
- **Tipo**: **Acesso**, **Retificação**, **Apagamento**, **Limitação**, **Portabilidade** ou **Oposição**;
- **Recebido em**: a data de chegada (não futura);
- **Detalhes**: o que é pedido, opcional.

Prima **Adicionar**. O prazo termina um mês após a receção. A tabela mostra **Recebido em**, **Pessoa**, **Tipo**, **Prazo** (ou a data de fecho) e **Estado**: **Aberto**, **Prorrogado**, **Em atraso** quando o prazo passou, **Atendido** ou **Recusado**. O número junto ao título conta os pedidos ainda abertos.

- **Prorrogar** (uma única vez): indique o motivo; o prazo passa para três meses a contar da receção. O motivo tem de ser comunicado à pessoa no primeiro mês.
- **Fechar**: escolha **Atendido** ou **Recusado** e descreva o que foi feito; num pedido recusado, o motivo e a norma que o justifica (por exemplo, dados que a lei obriga a conservar, como o livro de sócios).
- **Anonimizar agora** (apenas administrador e presidência, apenas pedidos de apagamento): se a pessoa já não tiver inscrições ativas em nenhuma associação, os seus dados são anonimizados de imediato, sem esperar pelos 15 anos (ver 18.5). Escolha a pessoa, se o pedido ainda não estiver ligado a uma ficha, verifique o resultado proposto e prima **Anonimizar e fechar o pedido**: o pedido passa a **Atendido** e o livro de sócios conserva o nome, como exige a lei.

> Os pedidos não se eliminam: o registo mostra como e quando a associação respondeu. Cada criação e alteração aparece no registo de auditoria, área **Privacidade**. A aplicação mantém o registo; a resposta em si (cópia dos dados, correções, apagamentos) prepara-se à parte.

## 18.5 Conservação dos dados pessoais

Quem já não tem qualquer relação com uma associação fica arquivado durante **15 anos** após o fim da última relação; depois os seus dados devem ser anonimizados. O fim da relação é o mais recente entre a saída, o fim ou a última renovação da inscrição e a última inscrição numa atividade ou evento, em qualquer associação gerida pela aplicação. Quem ainda tem uma inscrição ativa ou suspensa nunca é proposto.

O quadro **Conservação dos dados pessoais**, no fundo de **Definições › Dados da associação**, enumera as pessoas que chegaram a esse prazo com a data de **Fim da última relação**, e conta os convidados de eventos terminados até à mesma data. Nada acontece sozinho:
1. deixe selecionadas as pessoas a anonimizar (retire a marca de quem deve ser conservado mais tempo);
2. carregue em **Anonimizar** e, para confirmar, escreva o número indicado.

O que acontece:
- o nome e o apelido passam a um código como *ANON-000042*; o número de contribuinte, os contactos, a morada, a data e o local de nascimento são apagados;
- os atestados médicos e os respetivos ficheiros são eliminados; as notas de voluntariado, inscrições e participações são esvaziadas;
- os convidados dos eventos ficam apenas com um código e a sua inscrição, sem nome nem email;
- a ficha da pessoa deixa de poder ser alterada.

O que fica: o **livro de sócios**, obrigatório por lei, com os nomes; os lançamentos contabilísticos e os recibos; o registo de auditoria, onde a operação aparece como **Anonimização**.

> A anonimização não pode ser anulada. As cópias de segurança já criadas guardam os dados antigos até a rotação as substituir.
