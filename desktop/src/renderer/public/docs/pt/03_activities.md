# 3. Gestão de atividades

A página **Atividades** reúne cursos, oficinas e seminários. O botão **Códigos de desconto** no topo abre os códigos de desconto (ver o capítulo 9).

## 3.1 Lista de atividades

Para cada atividade, a tabela mostra:
- o nome e a categoria;
- o período (data de início e de fim);
- o número máximo de participantes, ou «Ilimitado» se não houver limite;
- o estado.

**Procurar atividades...** filtra por nome. As ações em cada linha são **Ver detalhes**, **Editar** e **Eliminar**.

## 3.2 Criar uma atividade

Prima **Adicionar atividade**.

### Dados principais
- **Nome da atividade** e **Categoria** são obrigatórios. As categorias são Curso, Oficina, Seminário e Outro.
- **Descrição** e **Local**.
- **Data de início** (obrigatória), **Data de fim**, **Hora de início** e **Hora de fim**.
- **Detalhes do horário**: nota livre, por exemplo «Seg./Qua. 18h-20h».

### Inscrição e custos
- **Custo** e **Tipo de inscrição**: Pagamento único, Mensal ou Anual.
- **Máximo de participantes**: deixe-o vazio se não houver limite.
- **Exigir inscrição** e **Gerar fatura**.
- **Caminho/URL do documento** e **Caminho/URL da imagem**, para anexar material.

Prima **Guardar atividade** para confirmar.

## 3.3 Página de detalhe

No topo, quatro indicadores: **Participantes**, **Receita**, **Custos** e **Resultado líquido**. Por baixo há seis separadores.

### Participantes
**Adicionar participante** abre a lista de sócios (**Selecionar sócio**) e um campo opcional **Código de desconto** (ver 9.3). A quota devida é o custo da atividade menos o eventual desconto. A tabela mostra o estado e o pagamento de cada participante (Pago, Pendente) com o montante devido e, se tiver sido usado, o código de desconto com o respetivo desconto; permite também remover o participante.

Em **Receita**, as quotas ainda não pagas contam pelo montante devido, já com o desconto aplicado.

### Horário
**Adicionar horário** regista as aulas recorrentes: dia da semana, hora de início e de fim, local (opcional).

### Formadores
**Adicionar formador** regista:
- nome próprio e apelido (obrigatórios), email, telefone;
- **Especialização** e **Certificações** (p. ex. CONI, FIGC, organismos desportivos italianos);
- **Tipo de remuneração** (À hora, Valor fixo ou Percentagem) e montante.

### Custos
**Adicionar custo** regista as despesas da atividade:
- descrição, montante e data (obrigatórios);
- categoria: Materiais, Equipamento, Pessoal, Aluguer / Espaço, Divulgação, Outro;
- fornecedor, **Custo recorrente** e notas.

Os custos entram no cálculo do Resultado líquido.

### Certificados
Escolha um modelo e prima **Emitir em lote** para emitir um certificado a cada participante ativo inscrito como sócio. Os modelos são criados na secção Certificados (capítulo 11).

### Importação CSV
Importe participantes a partir de um ficheiro CSV:
1. transfira o formato de exemplo;
2. prima **Gerar pré-visualização**, que mostra as linhas válidas, as linhas ignoradas e os erros;
3. prima **Confirmar importação**.

## 3.4 Relatório

O botão **Relatório** transfere um PDF de resumo da atividade: dados principais e número de participantes.

**Registo em Excel** transfere um ficheiro .xlsx com duas folhas: **Participantes** (inscrição e pagamentos) e **Presenças** (uma linha por pessoa e sessão), mais a folha **Aviso**.
