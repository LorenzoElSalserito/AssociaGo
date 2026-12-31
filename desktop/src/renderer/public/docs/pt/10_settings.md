# 10. Definições e base de dados

As **Definições** abrem-se a partir da barra lateral ou do menu do perfil, no canto superior direito. Os separadores são: **Perfil da associação**, **Finanças**, **Geral**, **Dados da associação**, **Assinaturas**, **Base de dados**, **Conjunto**, **Assistentes de IA**, **Registo de auditoria**, **Utilizadores** e **A minha conta**. Os separadores que a função não permite usar não aparecem (ver 10.7).

## 10.1 Perfil da associação

Para alterar os dados, prima **Editar perfil** e, quando terminar, **Guardar alterações**.
- **Identidade**: Nome da associação, Tipo, Código fiscal, Número de IVA, Data de fundação.
- **Contactos**: Email, Telefone, Morada, Localidade, Província, Código postal.
- **Órgãos sociais**: Presidente, Vice-presidente, Secretário, Tesoureiro. Estes nomes vão parar aos documentos oficiais: o relatório de contas anual e os signatários dos certificados.
- **Documentos**: Caminho/ligação dos estatutos e Caminho/ligação do regulamento.
- **Logótipo da associação**: prima **Carregar novo** e escolha um PNG ou JPG. Recomenda-se 500×500 px.
- **Configuração**: Formato do número de sócio (`YYYY` para o ano, `####` para o número sequencial) e Quota base.

> O formato do cartão e a quota base são guardados, mas o formulário do sócio ainda não os aplica automaticamente (ver o capítulo 2).

## 10.2 Finanças

Aqui gere os **Métodos de pagamento** com **Adicionar método**:
- **Nome do método**;
- **Tipo**: Numerário, Transferência bancária, Pagamento online, Outro;
- **Ativo**, ou seja, se o método está disponível nos movimentos;
- **Aplicar comissão**, com **Comissão fixa (€)** e/ou **Comissão percentual (%)**.

Cada método pode ser editado ou eliminado.

## 10.3 Geral

- **Idioma**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski e Português, cada um escrito na sua própria língua.
- **Tema**: Claro ou Escuro. A escolha produz efeito depois de **Guardar preferências**. O botão sol/lua na barra superior muda o tema de imediato.
- **Zoom da interface**: 25%, 50%, 75%, 100%, 125%, 150% ou 200%. Aplica-se de imediato e é memorizado. Em ecrãs muito pequenos, ou com um zoom grande, aparecem barras de deslocamento quando a janela não é suficientemente grande, para que nada fique cortado.
- **Densidade**: *Compacta* (a predefinição) mostra mais linhas nas tabelas; *Confortável* deixa mais espaço entre as linhas. Aplica-se de imediato e é memorizada.
- **Gestão de dados**: **Fazer cópia de segurança agora** (ver 10.6).
- **Informações da aplicação**: versão, licença, avisos legais, **Comunicar um erro** (abre um email já preenchido com a versão) e a caixa **Apoiar o AssociaGo** com **Doar para apoiar**.
- O botão **Apoiar o AssociaGo** (o coração no fundo da barra lateral) abre a qualquer momento o convite a um donativo voluntário, com os montantes sugeridos; feche-o com **Esc** para continuar a trabalhar.

## 10.4 Dados da associação, Assinaturas e Registo de auditoria

- **Dados da associação**: as Sedes, os Documentos e os Prazos da associação (ver o capítulo 18).
- **Assinaturas**: as assinaturas institucionais (ver o capítulo 16).
- **Registo de auditoria**: a lista das criações, alterações e eliminações de dados, com filtros por área, ação e datas (ver o capítulo 18).

## 10.5 Base de dados

O AssociaGo pode trabalhar com dois tipos de base de dados:

| | **SQLite local** (predefinição) | **MariaDB remota** |
|---|---|---|
| Onde estão os dados | Num ficheiro no computador | Num servidor MariaDB gerido pela sua organização |
| Utilização típica | Um único posto de trabalho | Vários postos de trabalho sobre os mesmos dados |
| Configuração | Nenhuma | Anfitrião, porta, base de dados, utilizador, palavra-passe |

A caixa no topo mostra a base de dados em uso: **Ativa: SQLite local** ou **Ativa: MariaDB**.

### Ligar uma base de dados MariaDB
1. Peça ao seu administrador uma **base de dados vazia e dedicada** e um utilizador com permissões de leitura, escrita e criação de tabelas.
2. Faça uma cópia de segurança (ver 10.6).
3. Ative **Utilizar base de dados remota** e preencha **Anfitrião**, **Porta** (normalmente 3306), **Nome da base de dados**, **Nome de utilizador** e **Palavra-passe**.
4. Se o servidor o exigir, ative **Utilizar ligação SSL**. O AssociaGo verifica o certificado do servidor.
5. Prima **Testar ligação**. O AssociaGo abre a ligação e tenta escrever e voltar a ler um valor temporário. Se for bem-sucedido, aparece «Ligação verificada: leitura e escrita bem-sucedidas.».
6. Prima **Guardar definições da base de dados**. A gravação repete o teste: se as credenciais estiverem erradas, a configuração não é guardada.
7. **Feche e volte a abrir o AssociaGo.** A nova ligação só é ativada quando o volta a abrir.

Da primeira vez que abre sobre uma base de dados vazia, o AssociaGo cria as tabelas e mostra o formulário do primeiro arranque (capítulo 1) para que possa criar a associação no servidor.

### O que convém saber
- **Os dados não são transferidos.** O SQLite local e a MariaDB continuam a ser dois arquivos separados. Para passar sócios de um para o outro, use a exportação e a importação CSV/JSON (capítulo 2).
- Para voltar ao SQLite, desative **Utilizar base de dados remota**, guarde e volte a abrir a aplicação. Os dados locais continuam lá.
- A palavra-passe da base de dados nunca volta a ser mostrada. Se deixar o campo vazio e não alterar o anfitrião, o utilizador e a base de dados, a palavra-passe guardada continua válida.
- Os erros de ligação não mostram endereços internos nem credenciais.

## 10.6 Cópia de segurança

**Fazer cópia de segurança agora** (Definições › Geral) guarda uma cópia da base de dados na pasta `backups` dos dados do AssociaGo (`~/.associago/backups` por predefinição). No fim, é mostrado o caminho do ficheiro.

- **SQLite**: uma cópia consistente da base de dados (`.db`), criada mesmo enquanto a aplicação está em uso.
- **MariaDB**: um instantâneo JSON (`.json`) de todas as tabelas.

A cópia de segurança inclui apenas a base de dados: os logótipos e os ficheiros externos não estão incluídos.


### Cópia de segurança automática

Em **Definições › Geral**, por baixo de **Fazer cópia de segurança agora**, o quadro **Cópia de segurança automática** copia a base de dados sozinho:
- **Frequência**: **Todos os dias**, **Todas as semanas** ou **Desativada**;
- **Cópias a conservar**: de 1 a 60; acima deste número, as cópias automáticas mais antigas são eliminadas.

Prima **Guardar**. Por baixo aparecem a data da última cópia, a da próxima e quantas cópias estão conservadas. As cópias automáticas ficam em `backups` com nomes que começam por `associago_auto_…`; as cópias manuais e as feitas antes de uma atualização nunca são eliminadas.

A primeira cópia chega cerca de dez minutos após o arranque e depois com a frequência escolhida, enquanto a aplicação está aberta. Com uma base de dados local, a cópia automática está ativa todos os dias, com 7 cópias, até a alterar; com um servidor MariaDB está desativada, porque as cópias cabem ao servidor. Se uma cópia falhar aparece um aviso: verifique o espaço livre e as permissões da pasta de dados.

### Cópia remota

Também em **Definições › Geral**, o painel **Cópia remota** envia uma cópia das cópias de segurança e dos documentos exportados para fora do computador. Em **Onde copiar** escolha:
- **Servidor WebDAV (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: o seu próprio servidor ou um serviço que fale WebDAV. Escolha-o em **Serviço** e complete o **Endereço WebDAV**; depois **Nome de utilizador** e **Palavra-passe da aplicação** (de preferência uma palavra-passe criada para a aplicação nas definições do servidor). O endereço deve começar por `https://`; `http://` só é admitido neste computador ou na rede local. Se o servidor usar um certificado próprio, **Testar a ligação** mostra a sua impressão digital: compare-a com a do servidor e marque **Confio neste certificado**.
- **Pasta sincronizada de uma nuvem (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: escolha a pasta que a aplicação da sua nuvem sincroniza, entre as encontradas no computador ou com **Procurar…**. O AssociaGo só escreve ficheiros no disco: a aplicação da nuvem envia-os, sem palavras-passe nem acessos para o AssociaGo.

Em **Pasta de destino** (normalmente `Suite`) o AssociaGo usa apenas `Suite/AssociaGo`: as cópias de segurança vão para `backups` e os documentos para uma pasta por associação e por ano. Escolha **Copiar as cópias de segurança** e **Copiar os documentos exportados**, prima **Testar a ligação** e depois **Guardar e ativar**.

A cópia começa depois da cópia de segurança ou da exportação e não a torna mais lenta. Ao lado de cada ficheiro há um ficheiro `.sha256` com a sua impressão digital; um ficheiro com o mesmo nome nunca é substituído. No servidor ficam tantas cópias automáticas como no computador; nada mais é apagado. Se uma cópia falhar, o painel indica-o e a cópia de segurança é repetida na verificação seguinte. **Pausar as cópias** para-as; **Esquecer o servidor** apaga as definições e a palavra-passe sem mexer nos ficheiros já copiados. A palavra-passe é guardada cifrada e nunca é mostrada.

### Exportar a base de dados

**Exportar base de dados** (mesmo separador) transfere uma cópia consistente da base de dados para onde escolher: um ficheiro `.db` para SQLite, um instantâneo `.json` para MariaDB. É a forma segura de levar os seus dados para outro computador: não copie à mão o ficheiro em uso.

### Restaurar a partir de uma cópia de segurança

**Restaurar a partir de uma cópia de segurança…** (apenas base de dados SQLite local) substitui os dados atuais pelos de um ficheiro `.db` do AssociaGo, passo a passo:

1. Escolha o ficheiro. O AssociaGo verifica-o antes de mexer em seja o que for: tem de ser uma base de dados do AssociaGo intacta, não mais recente do que a versão instalada. Um ficheiro danificado, de outra origem ou mais recente é recusado com o motivo.
2. Uma janela mostra o que o ficheiro contém (associações, pessoas, versão dos dados). Cancele ou confirme.
3. Ao confirmar, o AssociaGo guarda uma cópia dos dados atuais em `backups` (ficheiro `pre-restore_…`), para o serviço interno, substitui a base de dados e volta a iniciá-lo. O restauro fica registado no registo de atividade.
4. Se o serviço não arrancar com os dados restaurados, o AssociaGo repõe sozinho os dados anteriores e avisa-o.

No fim, prima **Recarregar o AssociaGo** e inicie sessão novamente. O instantâneo JSON da MariaDB serve de arquivo e não pode ser restaurado a partir da interface.

### Atualizações e a cópia automática

Quando uma nova versão do AssociaGo precisa de atualizar a base de dados, guarda primeiro, sozinha, uma cópia dos seus dados em `backups` (ficheiros `pre-migration_…`; são mantidos os cinco mais recentes). Se a cópia falhar, a atualização não começa e os seus dados ficam como estavam.

Se a atualização falhar, a alteração é anulada e os seus dados não mudam. O AssociaGo abre uma janela com quatro opções:

- **Restaurar a cópia de antes da atualização**: repõe os seus dados tal como estavam antes da atualização, para voltar à versão anterior do AssociaGo. A base de dados atual fica em `backups` (ficheiro `failed-upgrade_…`).
- **Abrir a pasta de registos**: mostra os ficheiros de registo.
- **Exportar o diagnóstico**: guarda um ficheiro de texto para enviar ao apoio técnico, com as versões, o erro e as linhas de aviso do registo; os endereços de email, códigos fiscais, IBAN, números e valores entre aspas são removidos.
- **Sair**.

## 10.7 Utilizadores e funções

Cada pessoa que trabalha para a associação tem a sua própria conta: inicia sessão com nome de utilizador e palavra-passe, e o **Registo de auditoria** mostra quem fez cada alteração (coluna **Quem**), incluindo inícios e fins de sessão e tentativas falhadas.

### A minha conta
**A minha conta** (no menu do perfil ou entre os separadores das **Definições**) mostra nome, nome de utilizador e função. Para alterar a palavra-passe, introduza a atual e duas vezes a nova, com pelo menos 10 caracteres. Os inícios de sessão memorizados com *Manter sessão iniciada* terão de ser repetidos.

### Gerir os utilizadores
O separador **Utilizadores** está reservado aos administradores.
- **Novo utilizador**: nome completo, nome de utilizador, função e uma palavra-passe provisória com pelo menos 10 caracteres. Comunique-a à pessoa: no primeiro início de sessão, ela escolhe uma própria.
- O botão do lápis altera nome e função; o nome de utilizador mantém-se. A nova função aplica-se de imediato, mesmo a quem já está a trabalhar.
- O botão da chave atribui uma nova palavra-passe provisória e fecha as sessões abertas da pessoa.
- **Desativar** fecha de imediato as sessões da pessoa e impede-a de entrar; **Reativar** devolve o acesso. As contas nunca são apagadas, para que o registo mantenha os nomes.
- Não é possível alterar a própria função nem desativar a própria conta: outro administrador tem de o fazer. Fica sempre pelo menos um administrador ativo.

### Funções
| Função | O que pode fazer |
|---|---|
| Administrador | Tudo, incluindo utilizadores, cópias de segurança e base de dados. |
| Presidente | Todos os dados e definições da associação e o registo de alterações; sem utilizadores nem base de dados. |
| Secretaria | Sócios, atestados médicos, privacidade, atividades, eventos, assembleias e comunicações. |
| Tesouraria | Receitas e despesas, orçamentos, contas anuais, métodos de pagamento e reembolsos aos voluntários. |
| Operador | Atividades, eventos, presenças, inventário e voluntários; consulta o resto. |
| Revisor | Consulta tudo, incluindo privacidade e registo de alterações; não altera nada. |
| Só leitura | Consulta os dados da associação; não altera nada. |

Todas as funções consultam os dados da associação, com algumas exceções: os atestados médicos só são visíveis para administrador, presidente e secretaria; os pedidos de privacidade e a conservação de dados também para o revisor; o registo de auditoria para administrador, presidente e revisor. Utilizadores e base de dados ficam com os administradores. Com as funções revisor e só leitura, uma faixa no topo lembra que os dados podem ser consultados mas não alterados. O AssociaGo verifica a função em cada operação, por isso uma ação que a função não permite é recusada mesmo quando iniciada de outra forma.

## 10.8 Conjunto: ligação ao LibrePM

O separador **Conjunto** (apenas administradores) liga a associação ao LibrePM, aberto no mesmo computador ou, com a rede local ligada, noutro computador da mesma rede. As duas aplicações trocam apenas referências (código, nome e estado de projetos, eventos, atividades); números fiscais, contactos e dados de saúde nunca saem do AssociaGo. Cada uma continua a funcionar sozinha.

Prima **Ligar e importar** e siga os passos:
1. **Ligar as duas aplicações**: mostrar um código para escrever no LibrePM, ou escrever aqui o código mostrado pelo LibrePM. O código serve uma só vez, durante cinco minutos; após cinco códigos errados é preciso esperar cinco minutos.
2. **Trazer os dados do LibrePM**: o AssociaGo lê o que o LibrePM já contém e pergunta que tipos rever.
3. Cada dado escolhido torna-se um passo em **Completar os dados**: **Ligar** a uma pessoa do registo (é sugerida a que tem o mesmo nome) ou **Manter como referência**. Nada é unido sozinho.

O painel mostra a que aplicação a associação está ligada, o último contacto e os avisos em espera. Se o LibrePM ficar fechado muito tempo, um aviso não entregue aparece em **Completar os dados** com **Tentar novamente**. **Desligar** termina a ligação: os dados de cada aplicação ficam onde estão. Ligações e desligamentos aparecem no **Registo de auditoria**, área **Conjunto**.

### Na rede local

Se o LibrePM estiver noutro computador da mesma rede, um administrador liga a **Rede local** no fim do separador **Conjunto**: escolhe o endereço deste computador, mantém a porta recomendada (47811) ou escolhe outra, lê o aviso e prime **Ligar a rede local**. O interruptor vale para toda a instalação e fica desligado até alguém o ligar. O AssociaGo passa então a responder aos outros computadores apenas para o conjunto, através de uma ligação cifrada, e apenas a uma aplicação ligada com um código.

Para ligar as aplicações, mostre o código como sempre: o painel mostra também o endereço e a **impressão digital** do certificado deste computador, para escrever e comparar no LibrePM. Para escrever aqui o código do LibrePM, introduza o endereço https que o LibrePM mostra, prima **Ler a impressão digital** e compare-a grupo a grupo com a que o LibrePM mostra: se um único carácter for diferente, não ligue as aplicações. A partir daí, cada aplicação só confia no certificado comparado. Se o certificado da outra aplicação mudar, o painel indica-o e nada é trocado até desligar e ligar de novo.

O certificado dura cinco anos e, um mês antes de expirar, o painel avisa. **Novo certificado** substitui-o e termina as ligações feitas na rede local com o anterior, que depois se fazem de novo. Ligar, desligar e cada novo certificado aparecem no **Registo de auditoria**.

## 10.9 Assistentes de IA

Um assistente de IA instalado neste computador (Claude Code, Claude Desktop, Codex, Gemini CLI ou outro que utilize MCP) pode ler os dados da associação e preparar rascunhos. A função está **desligada** até um administrador a ligar, e o AssociaGo nunca inicia um assistente por si.

> O que um assistente lê é enviado à empresa que o gere. Antes de ligar a função, confirme que a associação está de acordo.

### Ligar a função
Um administrador abre **Definições › Assistentes de IA** e ativa **Permitir assistentes de IA nesta associação**. O interruptor **Permitir também nomes, contactos e textos livres** é separado: sem ele, um assistente vê datas, locais, estados, totais e o número de sócios, mas não as pessoas. Desligar a função tem efeito imediato para todos e retira também a autorização sobre dados de pessoas.

Números fiscais, atestados médicos, pedidos sobre dados pessoais, movimentos individuais, votos e presenças nunca saem do AssociaGo, seja qual for a escolha.

### Ligar um assistente
Cada utilizador cria as suas próprias ligações:
1. Prima **Nova ligação** e escolha o assistente.
2. Escolha o que **Pode ler** e o que **Pode criar**. Só aparecem os itens permitidos pela sua função.
3. Escolha a **Duração** (7, 30, 90 ou 365 dias) e prima **Criar ligação**.
4. Prima **Copiar** e cole o texto onde indicado. Contém a chave, que não poderá ser vista novamente: se a perder, revogue a ligação e crie outra.

O assistente funciona enquanto o AssociaGo está aberto. Os eventos e as comunicações que cria são sempre **rascunhos**: verifique-os e depois confirme-os ou envie-os. Um prazo criado por um assistente é um prazo aberto normal.

**Revogar** fecha uma ligação de imediato. Uma mudança de palavra-passe também as fecha todas; se a sua função mudar, as permissões perdidas deixam de valer. Cada leitura, criação ou pedido recusado aparece no **Registo de auditoria**, área **Assistentes de IA**, com o nome da ligação.
