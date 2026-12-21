# 2. Gestão de sócios

A secção **Sócios** contém as fichas pessoais das pessoas inscritas na associação e as respetivas inscrições.

## 2.1 Lista de sócios

A tabela mostra o nome, o email, o cargo, a data de validade e o estado de cada sócio.
- **Procurar sócios...** filtra por nome próprio, apelido ou email.
- As ações em cada linha são **Editar**, **Renovar inscrição** e **Terminar a inscrição**; para os antigos sócios, **Readmitir**. Os antigos sócios estão ocultos: o interruptor **Mostrar … antigos sócios** volta a mostrá-los.
- No topo encontra **Registo de sócios**, **Aviso de privacidade** e, se a atualização tiver deixado dados por arrumar, um aviso com o botão **Começar** (ver 2.6).
- Nas associações **ASD** (associações desportivas amadoras italianas) também é mostrado o estado do atestado médico desportivo. No topo da lista, um aviso assinala os atestados caducados e os que caducam nos próximos 30 dias.

## 2.2 Novo sócio e edição

Prima **Adicionar sócio**, ou use *Inscrever novo sócio* a partir do Painel ou «Novo sócio» a partir da pesquisa de funções (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Dados pessoais
- **Nome próprio**, **Apelido**, **Data de nascimento** e **Sexo** são obrigatórios.
- **Código cadastral (p. ex. H501)** é o código italiano do município de nascimento (p. ex. H501 para Roma).
- **Código fiscal** é obrigatório. O botão **Calcular** obtém-no a partir do nome próprio, apelido, data de nascimento, sexo e código cadastral.
- Contactos: **Email**, **Telefone**, **Morada**, **Localidade**, **Código postal**.

> **Um único ficheiro de pessoas.** Cada pessoa aparece uma só vez, mesmo que seja sócia de várias associações ou voluntária. Se o código fiscal que introduz já estiver registado, o AssociaGo indica-o e reutiliza a mesma pessoa em vez de criar um duplicado; se já for sócia desta associação, a gravação é recusada.

### Inscrição
- **Número do cartão**: campo livre, mas único dentro da associação: se outro sócio já tiver esse número, a aplicação indica-o e não guarda. Se ficar vazio, o sócio não tem cartão.
- **Data de inscrição (pagamento recebido)**: obrigatória, não pode ser no futuro. Serve também como data de pagamento.
- **Tipo / Cargos**: pode assinalar mais do que um (Sócio efetivo, Sócio fundador, Sócio honorário, Presidente, Vice-presidente, Secretário, Tesoureiro, Membro da direção).

### Quota
Apenas para um novo sócio, **Registar pagamento da quota** cria também o movimento de receita em Finanças:
- montante sugerido de 20,00 €, editável;
- método escolhido entre Numerário, Transferência bancária, TPA / Cartão e PayPal.

Na edição, a caixa de verificação não está disponível: os pagamentos seguintes registam-se em Finanças. O formato do cartão e a quota base definidos nas Definições ainda não são aplicados automaticamente neste formulário.

### Atestado médico desportivo (apenas ASD)
A secção **Atestado médico desportivo** recolhe:
- o tipo (Competitivo ou Não competitivo);
- a data de emissão e a data de validade;
- o médico emissor, o estabelecimento de saúde e as notas.

### Consentimentos

Ao modificar uma pessoa já registada, a caixa **Consentimentos** mostra o que aceitou: o consentimento, o **Fundamento jurídico**, o dia em que foi dado, **Válido até** e o estado (**Válido**, **Expirado** ou **Retirado**). Para acrescentar um, escolha o **Consentimento** (E-mails informativos, Tratamento de dados para a inscrição, Fotografias e vídeos, Comunicação de dados a terceiros), o fundamento jurídico e, se necessário, o último dia de validade, e prima **Registar consentimento**. **Retirar**, após uma confirmação, termina o consentimento a partir desse momento: fica no histórico com a data da retirada. Para uma pessoa nova, a caixa aparece depois de guardar pela primeira vez. As mensagens informativas (capítulo 15) chegam apenas a quem tem um consentimento válido para receber e-mails informativos.

## 2.3 Renovação e fim da inscrição

- **Renovar inscrição** pede confirmação e passa a data de validade para **um ano a contar de hoje**. A renovação não regista nenhum pagamento: registe a quota em Finanças.
- **Terminar a inscrição** abre um formulário com o motivo (**Demissão**, **Exclusão**, **Falecimento**), a **data de saída** (não anterior à admissão) e notas para o registo. O sócio não é eliminado: continua no ficheiro de pessoas e no registo de sócios com a data de saída.
- **Readmitir** reabre a inscrição de um antigo sócio; o registo anota a readmissão.

## 2.4 Importação e exportação (ODS, Excel, CSV, JSON)

Prima **Importar ou exportar sócios** para abrir o painel.

### Carregamento em massa com uma folha de cálculo
1. Prima **Transferir o modelo (.ods)**: está em formato OpenDocument, aberto e livre, e abre no LibreOffice e em qualquer folha de cálculo. Se usar o Excel, prima **Modelo Excel (.xlsx)**: o conteúdo é o mesmo. O ficheiro tem três folhas:
   - **members**: a folha a preencher, uma linha por sócio. A primeira linha contém os nomes das colunas (não a altere), a segunda etiquetas legíveis. O estado e o sexo têm uma lista pendente.
   - **examples**: três exemplos prontos a copiar, **nunca importados**:
     - *Mario Rossi*, sócio completo com código fiscal, ativo;
     - *Giulia Bianchi*, sem código fiscal e com dois cargos (`MEMBER,SECRETARY`, separados por vírgula);
     - *Luca Verdi*, sócio **demissionário**: estado `RESIGNED`, com data e motivo de saída.
   - **Instruções**: o que escrever em cada coluna.
2. Preencha a folha **members**, guarde e escolha o ficheiro com **Ficheiro ODS, Excel, CSV ou JSON**.
3. Prima **Gerar pré-visualização**, verifique o resumo e, depois, **Confirmar importação**.

Regras:
- o nome próprio, o apelido e a data de admissão são obrigatórios; para os estados de saída (`RESIGNED`, `EXCLUDED`, `DECEASED`) também a **data de saída**;
- datas no formato `YYYY-MM-DD` ou `DD/MM/YYYY`, ou como datas da folha de cálculo;
- uma pessoa é reconhecida **apenas pelo código fiscal**. Se uma linha tiver o mesmo email de uma pessoa registada mas nenhum código fiscal em comum, é importada como uma nova pessoa e vai para **Completar os dados** como possível duplicado para verificar;
- se uma linha for inválida, a importação é bloqueada e nenhum dado é escrito;
- os sócios já inscritos são ignorados, sem substituir dados;
- limite de 5000 linhas e 5 MB por ficheiro.

### CSV e JSON
**Exemplo CSV** / **Exemplo JSON** transferem os mesmos exemplos nesses formatos; **Exportar** transfere todos os sócios atuais em ODS, Excel, CSV ou JSON. Na exportação CSV, as células que começam por `=`, `+`, `-` ou `@` são protegidas, para que as folhas de cálculo não as executem como fórmulas.

## 2.5 Registo de sócios

O **Registo de sócios** (menu Pessoas, ou botão na página Sócios) é o registo das admissões e saídas exigido por lei. O AssociaGo escreve-o em cada admissão, alteração de dados, saída e readmissão, e nunca permite eliminar as suas linhas.
- Cada inscrição tem um **número sequencial**, os dados da pessoa, o cartão, a data de admissão e a data de saída com o respetivo motivo.
- **Ano** mostra quem era sócio nesse ano (admitido até ao fim do ano e sem ter saído antes).
- **Exportar PDF** produz o registo para impressão, **Exportar CSV** o ficheiro para folha de cálculo.
- **Exportar para Excel** produz um ficheiro .xlsx com datas e números prontos a ordenar e filtrar; a última folha, **Aviso**, indica a associação, a data de criação e o convite a verificar o documento.
- As linhas *transferido do arquivo anterior* vêm da versão do AssociaGo que usava antes da atualização.

## 2.6 Completar os dados depois da atualização

As versões anteriores guardavam sócios, voluntários e utilizadores em arquivos separados. A atualização reúne-os num único ficheiro de pessoas **sem perder nada**: só liga as pessoas automaticamente quando o código fiscal coincide. O que não consegue colocar com certeza vai para **Completar os dados** (menu Pessoas), um caso de cada vez, com o que o arquivo antigo continha à esquerda e o formulário já preenchido à direita.

Exemplos:
- **Sócio a completar**: *Anna Neri* estava na antiga lista de sócios sem uma inscrição válida. Verifique os dados, escolha o estado e a data de admissão e prima **Registar a inscrição**; se não era sócia, **Manter apenas no ficheiro de pessoas, sem inscrição**.
- **Possível duplicado**: *Marco Gialli* aparece duas vezes com o mesmo email e sem código fiscal. Se forem pessoas diferentes, prima **São pessoas diferentes**.
- **Atestado médico a verificar**: o atestado pode estar associado à pessoa errada. Confirme ou prima **Associar a …**.
- **Voluntário sem associação** e **Participante da assembleia**: confirme ou corrija a ligação.

A partir da versão 0.2.3, a atualização verifica também as ligações entre os dados e os números de cartão:
- **Cartão repetido**: duas inscrições tinham o mesmo número. O número fica com a primeira; dê um novo à outra ou deixe-a por agora sem número.
- **Ligação removida**: um registo apontava para algo que já não existe (por exemplo um movimento ligado a uma inscrição eliminada). A ligação foi removida e o valor anterior é mostrado; prima **Já verifiquei**.
- **Registo posto de parte**: um registo ficou sem o elemento a que pertencia (por exemplo um voto numa moção eliminada). Não foi eliminado: encontra-o completo em **Dados conservados**.
- **Sem associação**: uma assembleia ou um bem do inventário guardado sem associação. Atribua-o à associação aberta.

**Mais tarde** adia um caso. Os casos resolvidos continuam na lista, em baixo, com o respetivo resultado.

**Fundir duas fichas é o último recurso.** Está em **Outras opções**: use-o apenas se duas fichas forem realmente a mesma pessoa e não conseguir corrigir os dados de outra forma. Escolha a ficha a manter e confirme; as ligações da outra passam para a ficha mantida e uma cópia da ficha removida fica no histórico. A fusão é recusada se as duas fichas tiverem códigos fiscais diferentes ou se forem ambas sócias da mesma associação.

## 2.7 Aviso de privacidade

Cada pessoa no ficheiro de pessoas deve receber o aviso de privacidade (artigos 13.º e 14.º do RGPD) e assiná-lo para os consentimentos. **O AssociaGo não o faz por si: é responsabilidade sua e da sua organização.**
- Da primeira vez que abre a página Sócios de cada associação, aparece um aviso: assinale a declaração de tomada de conhecimento para continuar.
- Sempre que guarda uma **base de dados remota** nas Definições, o aviso aparece de novo, porque os dados vão ficar no servidor de terceiros: indique-o no aviso e nomeie o fornecedor como subcontratante (artigo 28.º do RGPD).
- **Transferir o modelo (.odt)** dá-lhe um aviso para adaptar (abre no LibreOffice ou no Word): substitua o texto entre [parênteses retos] e peça a quem trata da privacidade que o verifique. O botão **Aviso de privacidade** na página Sócios volta a abri-lo a qualquer momento. O modelo está em italiano.

> O cartão de sócio para impressão ainda não está disponível a partir da interface.
