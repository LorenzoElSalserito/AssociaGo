# 1. AssociaGo: introdução, acesso e interface

O **AssociaGo** é a aplicação de secretária para a gestão de associações (as formas jurídicas italianas APS, ASD, ODV e ETS). Os seus dados ficam numa base de dados SQLite local, ou numa base de dados MariaDB gerida pela sua organização (ver o capítulo 10).

Este manual descreve as funções tal como existem na aplicação. Quando uma função está disponível apenas em parte, isso é indicado.

## 1.1 Primeiro arranque e início de sessão

### Primeiro arranque: configurar a associação
Se ainda não existir nenhuma associação no computador, o AssociaGo abre o formulário **Configurar nova associação**, dividido em duas secções:

1. **Dados da associação**: *Nome da associação*, *Tipo* (APS, ASD, ODV, ETS, Outro) e *Código fiscal (C.F.)*, o código fiscal italiano (codice fiscale). Por baixo do campo vê o formato esperado para o idioma escolhido: para o italiano são 11 algarismos.
2. **Acesso de administrador**: o *Nome completo*, o *Nome de utilizador* para iniciar sessão (de 3 a 64 caracteres: letras minúsculas, algarismos, ponto, hífen ou sublinhado), o *Email do administrador* e a *Palavra-passe do administrador*, com pelo menos 10 caracteres. O ícone do olho mostra ou oculta a palavra-passe.

Selecione **Manter sessão iniciada** para entrar automaticamente da próxima vez e prima **Inicializar base de dados**. Se faltar um campo ou não for válido, aparece um resumo dos erros e nada é criado. No fim, a aplicação abre diretamente, com a conta de administrador.

### Início de sessão
Nos arranques seguintes vê **Selecionar associação** com as associações já utilizadas neste computador. Pode selecioná-las com o rato ou com o teclado (Tab e depois Enter).

- Escolha a associação, introduza o **Nome de utilizador** e a palavra-passe e prima **Iniciar sessão**. O nome de utilizador do último início de sessão neste computador já está preenchido.
- Cada pessoa tem a sua própria conta, com uma função que decide o que pode alterar (ver 10.7).
- Se um administrador atribuiu uma palavra-passe provisória, no primeiro início de sessão escolhe-se uma própria (**Escolher a palavra-passe**) antes de continuar.
- **Manter sessão iniciada** memoriza o início de sessão neste computador durante 30 dias: da próxima vez entra-se sem palavra-passe. **Terminar sessão** ou uma alteração da palavra-passe anula-o.
- Após 30 minutos sem atividade, a sessão expira e volta o ecrã de início de sessão.
- Após cinco tentativas erradas seguidas, a tentativa seguinte tem de esperar 30 segundos; a espera duplica a cada novo erro, até 15 minutos.
- **Adicionar outra associação** abre novamente o formulário de configuração.
- O ícone do caixote do lixo remove a associação da lista deste computador, depois de uma confirmação. Os dados na base de dados não são eliminados.
- No canto superior direito está o botão do idioma, com um globo e o código do idioma em uso (por exemplo PT). Abre um menu com os oito idiomas, cada um escrito na sua própria língua: Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. O idioma em uso tem uma marca de verificação. Também o pode usar a partir do teclado: as teclas de seta percorrem a lista, Enter escolhe, Esc fecha o menu e escrever uma letra salta para o idioma que começa por ela.

No arranque, o AssociaGo verifica as associações da lista e remove as que já não existem na base de dados em uso, por exemplo depois de mudar para outra base de dados.

### A partir de uma versão anterior: a conta pessoal
As associações criadas com versões anteriores usavam uma só palavra-passe para todos. No primeiro início de sessão após a atualização, o ecrã indica-o: introduza essa palavra-passe como habitualmente e abre-se **Criar a conta pessoal**. Indique *Nome completo*, *Nome de utilizador* e uma palavra-passe com pelo menos 10 caracteres, duas vezes, e prima **Criar a conta e iniciar sessão**. Esta primeira conta é de administrador; a partir daí, a antiga palavra-passe deixa de abrir o que quer que seja. Os dados da associação ficam onde estão. As outras pessoas são adicionadas em **Definições › Utilizadores** (ver 10.7).

### Recuperação da palavra-passe
Prima **Esqueceu-se da palavra-passe?** no ecrã da palavra-passe. O procedimento abre-se também sozinho após duas tentativas erradas.

1. **Estas associações são suas?** Escolha a associação e confirme com **Sim**.
2. Introduza o **código fiscal da associação** e prima **Continuar**.
3. Escolha o administrador cujo acesso vai ser recuperado e introduza duas vezes a nova palavra-passe (pelo menos 10 caracteres).
4. **Repor palavra-passe** guarda a nova palavra-passe e inicia sessão de imediato. Os inícios de sessão memorizados dessa conta são anulados.

A recuperação aplica-se apenas a administradores: com outra função, peça a um administrador uma palavra-passe provisória. Numa associação que ainda usa a palavra-passe única, o passo 3 pede apenas a nova palavra-passe; após o início de sessão, cria-se a conta pessoal.

> A recuperação baseia-se no código fiscal registado. Quem tiver acesso ao computador e conhecer o código fiscal pode repor a palavra-passe de um administrador: proteja a conta do sistema operativo.

## 1.2 Interface

### Navegação
A barra lateral agrupa as secções em *Visão geral*, *Pessoas*, *Atividades*, *Administração*, *Governação* e *Apoio*. O botão em baixo recolhe-a para mostrar apenas ícones, e volta a expandi-la. Também em baixo encontra a versão da aplicação. Numa janela estreita ou com um zoom grande, a barra lateral mostra apenas ícones (o nome aparece quando aponta para um deles); nas janelas mais estreitas, a barra lateral fica em ícones e o botão em baixo abre-a por inteiro sobre a página; Esc ou um clique fora fecha-a. Com o teclado, passa de um item para outro com as setas, Home e End. A barra superior mostra onde está (associação e secção) por cima do título da página. No topo da barra lateral vê a associação com que está a trabalhar; se usar mais do que uma neste computador, **Mudar de associação** leva-o de volta ao ecrã de início de sessão para escolher outra (em cada uma, entra-se com a própria conta). Em todas as páginas, os botões de ação ficam numa só fila, com a ação principal em primeiro lugar; quando não há espaço suficiente, os restantes passam para o menu **Mais ações** (o botão com três pontos). Nas listas, enquanto pesquisa, o número de linhas restantes aparece junto ao campo (por exemplo «3 de 12»); se a pesquisa não encontrar nada, **Limpar filtros** repõe a lista completa. Quem usa o teclado pode premir Tab ao abrir para ativar **Saltar para o conteúdo**.

### LibrePM
Se o LibrePM também estiver instalado no mesmo computador, **Abrir o LibrePM** aparece por baixo do nome da associação: inicia o LibrePM ou trá-lo para primeiro plano. Se o LibrePM não estiver instalado, o botão não aparece. As ligações `associago://` abertas a partir do LibrePM ou de outros programas levam ao registo que indicam, depois de iniciar sessão.

### Pesquisa de funções (paleta de comandos)
Prima **Procurar uma função** na barra superior ou <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> no macOS). Escreva o nome de uma secção, ou «Novo sócio» para abrir diretamente o formulário de inscrição. Use as setas para se deslocar, Enter para abrir e Esc para fechar.

### Listas
As listas de sócios, o registo de sócios, voluntários, presenças, atividades, eventos, assembleias, inventário e códigos de desconto, bem como os movimentos de Finanças, os certificados emitidos, as mensagens e os participantes de um evento, funcionam todas da mesma forma:
- clique no cabeçalho de uma coluna para ordenar; um segundo clique inverte a ordem. Os sócios são ordenados por apelido, o registo por número, e os eventos, assembleias, presenças, movimentos, certificados e mensagens do mais recente para o mais antigo;
- com mais de 25 linhas, escolha no fundo da lista quantas linhas mostrar por página (25, 50 ou 100) e passe de uma página para outra com as setas;
- o nome abre a ficha, também a partir do teclado com <kbd>Tab</kbd> e <kbd>Enter</kbd>. A ordem e a página mantêm-se quando volta à lista.

### Tema claro e escuro
O botão sol/lua na barra superior muda o tema e memoriza-o. Também o pode escolher em **Definições › Geral**: aí a escolha tem de ser confirmada com **Guardar preferências**.

### Menu do perfil
O círculo com as iniciais, no canto superior direito, mostra o nome, a função e a associação. Contém:
- **A minha conta**: nome, nome de utilizador, função e alteração da palavra-passe (ver 10.7);
- **Definições**;
- **Informações da aplicação**: versão, licença AGPLv3, avisos legais e o botão **Doar para apoiar**;
- **Terminar sessão**, que encerra a sessão. Se tinha escolhido *Manter sessão iniciada*, esse início de sessão automático é removido.

### Ligação ao motor de dados
O AssociaGo usa um motor local que arranca juntamente com a aplicação.
- Se o motor não responder no arranque, aparece um ecrã com **Tentar novamente**.
- Se a ligação cair enquanto trabalha, aparece o aviso «Servidor inacessível» com **Tentar novamente**. As leituras são repetidas, as gravações não: antes de repetir uma gravação, verifique se já tinha sido concluída.

## 1.3 Painel

O **Painel** é a primeira página depois de iniciar sessão.

### Indicadores principais
Três cartões, cada um com uma ligação para a respetiva secção:
1. **Sócios ativos**: número de sócios com o estado *ativo* e número de novos sócios no mês corrente. O estado é o que está registado na inscrição: a data de validade não é verificada de novo automaticamente.
2. **Saldo de tesouraria**: receitas menos despesas registadas em Finanças, com o total de receitas (verde) e de despesas (vermelho) do mês corrente.
3. **Próximos eventos**: eventos futuros que não foram cancelados, com o nome e a data do próximo.

### Atividade recente
Mostra as últimas 5 operações: novos sócios, pagamentos, eventos. **Ver tudo** mostra até 20. A seta junto a cada linha abre a secção correspondente.

### Ações rápidas
- **Inscrever novo sócio** abre o formulário de inscrição.
- **Criar evento** abre o formulário de novo evento.
- **Registar pagamento** leva-o a Finanças.

Se os dados não carregarem, aparece uma mensagem com **Tentar novamente**.

### Manual
Este manual abre-se a partir do item **Manual do utilizador** na barra lateral e segue o idioma da interface.

## 1.4 Instalação e atualização

Transfira o AssociaGo apenas a partir da página oficial de versões do projeto. Por agora, os pacotes para Windows e macOS não têm assinatura digital: o sistema operativo não reconhece o editor e mostra um aviso da primeira vez que os abre. É normal; eis como continuar.

### Windows
1. Execute o instalador (`.exe`).
2. Se aparecer **O Windows protegeu o seu PC**, selecione **Mais informações**.
3. Selecione **Executar mesmo assim**.

### macOS
1. Transfira o ficheiro `.dmg` (`arm64`, para Macs com Apple silicon, M1 ou posterior; os Macs Intel não são suportados), abra-o e arraste o AssociaGo para a pasta **Aplicações**.
2. Abra o AssociaGo. Se o macOS indicar que não consegue verificar o programador, selecione **Concluído** (ou **OK**).
3. Abra **Definições do Sistema › Privacidade e segurança**, desloque-se até à mensagem sobre o AssociaGo, selecione **Abrir mesmo assim** e confirme com a palavra-passe do seu Mac.

Se, em vez disso, o macOS indicar que o AssociaGo «está danificado e não pode ser aberto», abra o **Terminal**, execute `xattr -cr /Applications/AssociaGo.app` e abra novamente a aplicação.

Só precisa de fazer isto uma vez: a partir daí, o AssociaGo abre normalmente. Depois de uma atualização, o aviso pode aparecer mais uma vez.

### Linux
- **AppImage**: torne o ficheiro executável (*Propriedades › Permissões* no menu do ficheiro, ou `chmod +x associago_v*.AppImage`) e execute-o.
- **Debian, Ubuntu e derivadas**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE e derivadas**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (no openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Atualização
Instale a nova versão por cima da existente: os seus dados e definições ficam onde estão. Antes de alterar a estrutura da base de dados, o AssociaGo guarda sozinho uma cópia dela.
