-- Plataforma de Cursos — Fase 2 · Carga do curso "Competências Digitais para o Serviço Público"
-- Gerado a partir de curso-competencias-digitais.md (versão reconstruída em 17/12/2026).
-- Pré-requisitos: schema.sql e seed.sql executados; sua conta criada e promovida a admin
-- (docs/SETUP.md, passo 5). Troque 'SEU-EMAIL' pelo seu e-mail e execute.
-- Idempotente: apaga e recria módulos/aulas/questionários do curso a cada execução.
-- O curso entra como RASCUNHO: revise e publique na área do professor/admin.

do $$
declare
  v_owner uuid;
  v_course bigint;
  v_module bigint;
  v_lesson bigint;
begin
  select id into v_owner from auth.users where email = 'SEU-EMAIL';
  if v_owner is null then
    raise exception 'Usuário não encontrado: crie a conta, vire admin e rode de novo.';
  end if;

  insert into public.courses (owner_id, slug, title, subtitle, description, category, price_cents, status)
  values (
    v_owner,
    'competencias-digitais-servico-publico',
    'Competências Digitais para o Serviço Público',
    'Segurança, privacidade, transparência e qualidade da informação',
    'Capacitação on-line de 30 horas para servidores públicos: segurança da informação, LGPD na prática, Lei de Acesso à Informação, novas tecnologias e eficiência, e papel, qualidade e consolidação da informação. Cada módulo tem aulas, questionário de verificação e certificado de conclusão.',
    'Serviço Público',
    0,
    'rascunho'
  )
  on conflict (slug) do update
    set title = excluded.title, subtitle = excluded.subtitle,
        description = excluded.description, category = excluded.category
  returning id into v_course;

  delete from public.modules where course_id = v_course;


  insert into public.modules (course_id, title, position) values (v_course, 'Introdução', 0) returning id into v_module;
  insert into public.lessons (module_id, title, kind, body, is_preview, position)
  values (v_module, 'Boas-vindas e como estudar', 'texto', $curso$## Apresentação

No serviço público, você trabalha todos os dias com informações que importam: dados de cidadãos, prontuários, cadastros, relatórios e decisões que afetam vidas. Este curso foi feito para você proteger essas informações, respeitar a privacidade de quem é atendido, responder com transparência e produzir dados de qualidade — com linguagem simples, exemplos do cotidiano e exercícios práticos.

Ao concluir o curso, você será capaz de:

- Aplicar medidas essenciais de **segurança da informação** no seu trabalho diário;
- Tratar dados pessoais conforme a **LGPD**, sabendo o que pode coletar, como compartilhar e como responder aos direitos dos cidadãos;
- Garantir o direito de acesso à informação conforme a **LAI**, com respostas claras e dentro do prazo;
- Usar **ferramentas digitais e inteligência artificial** com eficiência, ética e acessibilidade;
- Cuidar da **qualidade e da consolidação da informação**, para que cadastros, relatórios e indicadores sejam confiáveis.

## Estrutura do curso

| Módulo | Tema | Carga |
|---|---|---|
| Introdução | Boas-vindas e como estudar | — |
| 1 | Segurança da Informação no Dia a Dia | 6h |
| 2 | LGPD na Prática — Proteção de Dados Pessoais | 6h |
| 3 | LAI e Transparência Ativa | 6h |
| 4 | Novas Tecnologias e Eficiência | 6h |
| 5 | Papel, Qualidade e Consolidação da Informação | 6h |

Cada módulo tem aulas curtas, um **questionário de verificação** (nota mínima de 70% para avançar) e indicações de **leitura complementar gratuita** e **vídeos** de fontes oficiais. Ao final dos cinco módulos, você emite o certificado.

## Como estudar

- Reserve de 1 a 2 horas por semana; você pode pausar e retomar quando quiser.
- Faça anotações ligando cada conceito a uma situação do seu setor.
- Responda ao questionário de cada módulo sem consultar o texto; depois revise os comentários das questões.
- Em caso de dúvida sobre uma situação real, consulte a supervisão ou o encarregado de dados da sua instituição — nunca improvise com dados de cidadãos.

---

## Introdução — Boas-vindas

Bem-vindo(a) ao curso **Competências Digitais para o Serviço Público**.

Segurança, privacidade e transparência não são assuntos só do setor de tecnologia: são responsabilidades de **todos** os servidores. Você é a primeira linha de defesa dos dados dos cidadãos — e também a primeira pessoa que o cidadão procura quando precisa de uma informação.

Guarde estes princípios ao longo do curso:

- **Proteger dados é proteger pessoas.**
- **Transparência constrói confiança.**
- **Dado de qualidade gera decisão de qualidade.**
- **Tecnologia é ferramenta, não ameaça** — desde que usada com critério.

---$curso$, true, 1);


  -- Módulo 1: Segurança da Informação no Dia a Dia
  insert into public.modules (course_id, title, position) values (v_course, $curso$Segurança da Informação no Dia a Dia$curso$, 1) returning id into v_module;
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Por que a segurança da informação importa$curso$, 'texto', $curso$Segurança da informação é o conjunto de práticas que protege as informações contra acesso indevido, alteração e perda. Ela se apoia em três pilares:

- **Confidencialidade:** só pessoas autorizadas acessam a informação;
- **Integridade:** a informação não é alterada sem autorização;
- **Disponibilidade:** a informação está acessível quando quem tem direito precisa dela.

No serviço público de saúde, esses pilares protegem prontuários, exames, cadastros e sistemas inteiros. Quando falham, as consequências são reais:

- **Dezembro de 2021:** um ataque cibernético tirou do ar sistemas do Ministério da Saúde, incluindo plataformas ligadas à vacinação, por vários dias. O país sentiu, na prática, o que significa perder a **disponibilidade** da informação.
- **2020:** credenciais de acesso a bases do Ministério da Saúde ficaram expostas publicamente, permitindo o acesso a dados de milhões de brasileiros. Foi uma falha de **confidencialidade** — e um alerta de que senhas e acessos mal guardados colocam cidadãos em risco.
- Vazamentos também geram **fraudes** (abertura de contas e compras em nome da vítima), **perda de confiança** da população e **responsabilização** da instituição e, em certos casos, do servidor.

A lição é direta: a maioria dos incidentes começa com algo simples — uma senha fraca, um clique em link falso, um computador sem bloqueio. Por isso, a sua atenção diária vale mais do que qualquer equipamento caro.$curso$, 1);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Senhas fortes e autenticação em dois fatores$curso$, 'texto', $curso$A senha é a chave da sua identidade digital no trabalho. Trate-a como a chave da sua casa: não empreste, não deixe cópia embaixo do tapete e troque a fechadura se houver suspeita.

**O que torna uma senha forte hoje:**

- **Comprimento acima de tudo:** use frases-senha com 12 ou mais caracteres, fáceis de lembrar para você e difíceis de adivinhar para outros — por exemplo, uma frase curta com números e símbolos.
- **Única para cada sistema:** se um serviço vazar, os outros continuam protegidos.
- **Sem dados pessoais:** nada de nome, data de nascimento, time de futebol ou sequências como `123456`.
- **Guardada em gerenciador de senhas** (como o Bitwarden, gratuito e de código aberto): você memoriza uma senha-mestra e o gerenciador cuida do resto.
- **Troca com critério:** troque a senha quando houver suspeita de comprometimento ou quando o sistema pedir — trocas forçadas e frequentes sem motivo levam a senhas previsíveis.

**Autenticação em dois fatores (2FA/MFA):** sempre que o sistema oferecer, ative. Além da senha, ele pede um segundo elemento (código no aplicativo autenticador ou confirmação no celular). Mesmo que alguém descubra sua senha, não entra sem o segundo fator. É a medida individual mais eficaz contra invasões de conta.

**Nunca** compartilhe sua senha — nem com colegas, nem com a chefia, nem com o suporte técnico. Quem pede sua senha por telefone, e-mail ou mensagem está tentando um golpe (veja a próxima aula). No serviço público, cada acesso feito com o seu login é registrado como **seu**.$curso$, 2);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Phishing e engenharia social: o golpe que mira você$curso$, 'texto', $curso$**Engenharia social** é o conjunto de técnicas para enganar pessoas e fazê-las entregar senhas, dados ou dinheiro. O **phishing** é a forma mais comum: mensagens falsas que imitam bancos, chefias, empresas e órgãos públicos.

Os golpes chegam por e-mail, WhatsApp, SMS, ligações e até QR codes colados em lugares públicos. Fique atento aos sinais:

- **Urgência e ameaça:** “sua conta será bloqueada hoje”, “pague agora”;
- **Remetente estranho:** endereço parecido com o oficial, mas com letras trocadas ou domínio diferente;
- **Pedido incomum:** transferir dinheiro, enviar lista de pacientes, informar senha ou código;
- **Links e anexos inesperados**, erros de português e ofertas boas demais.

**Como se proteger:**

1. Não clique em links nem abra anexos de mensagens suspeitas.
2. Verifique o endereço completo do remetente e, em links, confira o destino antes de clicar.
3. Pedido estranho de chefe ou colega? Confirme por outro canal — ligue ou fale pessoalmente.
4. Nunca informe senha ou código de verificação a ninguém, em nenhum canal.
5. **Reporte** a mensagem ao setor de TI e avise os colegas; depois apague.

Exemplo clássico: um e-mail “do chefe” pedindo o envio urgente de uma lista de pacientes. A conduta correta é não enviar, confirmar pessoalmente com o chefe e reportar ao TI. No Módulo 2 você verá que esse envio, além de golpe, violaria a LGPD.$curso$, 3);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Dispositivos, redes e local de trabalho$curso$, 'texto', $curso$- **Bloqueie a tela** sempre que sair da mesa (no Windows, `Win + L`). Computador desbloqueado é convite para acesso indevido — e o registro fica no seu nome.
- **Mesa limpa:** não deixe prontuários, listas impressas ou anotações com senhas sobre a mesa; guarde em local fechado.
- **Atualizações:** instale as atualizações do sistema e dos programas quando forem oferecidas; elas corrigem falhas exploradas por criminosos.
- **Celular e tablet:** senha ou biometria ativados, sistema atualizado, aplicativos apenas das lojas oficiais e localização remota ligada para casos de perda.
- **Redes:** evite acessar sistemas de trabalho em Wi-Fi público aberto. Se for indispensável, use apenas os meios aprovados pela instituição.
- **Perda ou roubo de aparelho com acesso ao trabalho:** avise o TI **imediatamente** para bloquear acessos e, se necessário, apagar os dados remotamente.$curso$, 4);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Arquivos: onde guardar, como classificar, backup e descarte$curso$, 'texto', $curso$**Onde guardar.** Dados de trabalho ficam na **nuvem institucional** ou no computador da instituição, com acesso controlado e backup. Evite celular pessoal, e-mail pessoal e pen drives: são fáceis de perder e difíceis de auditar. Se um pen drive for inevitável, use um criptografado e autorizado.

**Como classificar.** Nem todo documento pode circular livremente. A Lei de Acesso à Informação (LAI) trabalha com informações **públicas** e informações **sigilosas** classificadas em graus — **reservado** (sigilo por até 5 anos), **secreto** (até 15 anos) e **ultrassecreto** (até 25 anos) — além das **informações pessoais**, protegidas por até 100 anos. No dia a dia, a regra prática é:

- Informação pública (horários, protocolos gerais, serviços): pode compartilhar;
- Informação com dados pessoais ou de uso interno: acesso só de quem precisa, por canal seguro;
- Informação sigilosa classificada: acesso mínimo, rastreado, conforme a classificação.

Na dúvida, trate como restrita e pergunte à supervisão.

**Backup (cópia de segurança).** Use a regra **3-2-1**: 3 cópias dos dados importantes, em 2 mídias diferentes, com 1 cópia fora do local (a nuvem institucional cumpre bem esse papel). E o essencial: **teste a restauração** de tempos em tempos — backup que nunca foi testado é apenas uma esperança.

**Descarte.** Papel com dados pessoais não vai para o lixo comum: use fragmentação ou coleta segura definida pela instituição. Arquivos digitais devem ser excluídos definitivamente dos locais onde não são mais necessários, conforme os prazos de guarda (você verá os prazos de prontuário no Módulo 2).$curso$, 5);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Incidentes e emergências: o que fazer$curso$, 'texto', $curso$Incidente é qualquer evento que comprometa ou possa comprometer a segurança: suspeita de invasão, vírus, perda de aparelho, envio de dados para a pessoa errada, sistema fora do ar.

**Conduta imediata:**

1. **Não tente resolver sozinho** nem “investigar” por conta própria — você pode apagar evidências importantes.
2. Em suspeita de invasão ou vírus: **desconecte o computador da rede** (cabo ou Wi-Fi) e **avise o TI imediatamente**. Não instale programas de “limpeza” nem clique em avisos de pop-up.
3. **Anote** o que aconteceu: horário, o que você viu, o que clicou, quem mais pode ter sido afetado. Esse registro ajuda a resposta e a comunicação oficial do incidente.
4. Troque sua senha a partir de **outro dispositivo confiável**, se o TI orientar.
5. Se dados pessoais de cidadãos podem ter sido expostos, o fato deve chegar ao **encarregado de dados (DPO)** da instituição: pela LGPD, incidentes relevantes precisam ser comunicados à ANPD e aos titulares, e o regulamento da ANPD fixa prazo curto (3 dias úteis) para a comunicação à Autoridade. A sua rapidez em avisar é o que torna isso possível.

**Lembrete do módulo:** senhas fortes com dois fatores, desconfiança de mensagens urgentes, tela bloqueada, dados na nuvem institucional, backup testado e incidente reportado sem demora. Segurança é hábito, não evento.$curso$, 6);

  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Questionário do Módulo 1', 'questionario', 'Responda às 10 questões. Nota mínima: 7 acertos. Você pode refazer após revisar o conteúdo.', 7) returning id into v_lesson;
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Os três pilares da segurança da informação são:$curso$, $curso$["Rapidez, economia e sigilo", "Confidencialidade, integridade e disponibilidade", "Senha, antivírus e backup", "Sigilo, anonimato e velocidade"]$curso$::jsonb, 1, 1);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Sobre senhas, a prática mais segura é:$curso$, $curso$["Usar a mesma senha forte em todos os sistemas, para não esquecer", "Trocar a senha toda semana, mesmo sem suspeita", "Usar frase-senha longa e única por sistema, guardada em gerenciador de senhas", "Anotar a senha em papel guardado na gaveta"]$curso$::jsonb, 2, 2);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A autenticação em dois fatores (2FA) protege porque:$curso$, $curso$["Torna a senha mais longa automaticamente", "Exige um segundo elemento além da senha, barrando quem só descobriu a senha", "Impede o recebimento de e-mails falsos", "Substitui a necessidade de senha"]$curso$::jsonb, 1, 3);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Você recebe um e-mail “da direção” pedindo o envio urgente de uma lista de pacientes por anexo. A conduta correta é:$curso$, $curso$["Enviar rapidamente, pois veio da direção", "Responder pedindo a senha do sistema para anexar", "Não enviar, confirmar por outro canal com a direção e reportar ao TI", "Encaminhar para os colegas decidirem"]$curso$::jsonb, 2, 4);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Ao sair da mesa por alguns minutos, você deve:$curso$, $curso$["Deixar o computador ligado para não perder tempo", "Bloquear a tela e guardar documentos com dados pessoais", "Pedir ao colega para “ficar de olho”", "Desligar o monitor apenas"]$curso$::jsonb, 1, 5);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Dados de trabalho devem ser guardados preferencialmente:$curso$, $curso$["No celular pessoal, para acessar de qualquer lugar", "Em pen drive comum, por ser prático", "No e-mail pessoal", "Na nuvem institucional ou no computador da instituição, com acesso controlado"]$curso$::jsonb, 3, 6);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A regra de backup 3-2-1 significa:$curso$, $curso$["3 senhas, 2 fatores, 1 computador", "3 cópias, em 2 mídias diferentes, com 1 cópia fora do local", "Backup a cada 3 dias, 2 vezes por semana, 1 vez ao mês", "3 arquivos por pasta, 2 pastas por usuário, 1 servidor"]$curso$::jsonb, 1, 7);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Pela LAI, os graus de sigilo de uma informação classificada são:$curso$, $curso$["Público, restrito e sigiloso", "Reservado, secreto e ultrassecreto", "Interno, externo e confidencial", "Baixo, médio e alto"]$curso$::jsonb, 1, 8);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Diante de uma suspeita de vírus no computador, a conduta correta é:$curso$, $curso$["Instalar um programa de limpeza indicado por um pop-up", "Continuar trabalhando e observar por alguns dias", "Desconectar da rede, avisar o TI e registrar o ocorrido", "Formatar o computador imediatamente por conta própria"]$curso$::jsonb, 2, 9);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Se um incidente pode ter exposto dados pessoais de cidadãos, além do TI, quem precisa ser acionado com urgência?$curso$, $curso$["A imprensa local", "O encarregado de dados (DPO) da instituição, para avaliar a comunicação à ANPD e aos titulares", "Os próprios cidadãos, por mensagem de WhatsApp", "Ninguém, se o problema já foi resolvido"]$curso$::jsonb, 1, 10);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Leitura complementar e vídeos', 'texto', $curso$**Leituras gratuitas**

- **Segurança da Informação para Todos** (curso gratuito, 24h — EV.G/Enap): https://www.escolavirtual.gov.br/curso/1256 — aprofunda senhas, golpes e boas práticas em linguagem acessível.
- **Cartilha de Segurança para Internet — Fascículo Proteção de Dados** (CERT.br/NIC.br): https://cartilha.cert.br/fasciculos/protecao-de-dados/fasciculo-protecao-de-dados.pdf — como proteger dados pessoais e reconhecer riscos, inclusive no celular.
- **Dicas Rápidas de Segurança** (CERT.br/NIC.br): https://cartilha.cert.br/dicas-rapidas/ — consulta rápida para reforçar cada aula.

**Vídeos**

- **Senhas Seguras** (Cidadão na Rede — NIC.br/Ceptro.br): https://www.youtube.com/watch?v=WCtw4hBC1F4
- **Não caia em golpes online** (Cidadão na Rede — NIC.br/Ceptro.br): https://www.youtube.com/watch?v=jxBnvHuGAb0$curso$, 8);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Senhas Seguras$curso$, 'video', $curso$WCtw4hBC1F4$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 9);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Não caia em golpes online$curso$, 'video', $curso$jxBnvHuGAb0$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 10);

  -- Módulo 2: LGPD na Prática: Proteção de Dados Pessoais
  insert into public.modules (course_id, title, position) values (v_course, $curso$LGPD na Prática: Proteção de Dados Pessoais$curso$, 2) returning id into v_module;
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$O que são dados pessoais (e por que saúde é sensível)$curso$, 'texto', $curso$**Dado pessoal** é qualquer informação que identifica ou pode identificar uma pessoa: nome, CPF, endereço, telefone, foto, número de prontuário. **Dado pessoal sensível** é aquele que pode gerar discriminação e, por isso, recebe proteção reforçada: origem racial ou étnica, religião, opinião política, filiação sindical, **dados de saúde**, vida sexual, dados genéticos e biométricos.

Na saúde, praticamente tudo o que você manipula é dado sensível: diagnóstico, exame, medicamento, alergia, histórico. Isso não significa que você não possa trabalhar com esses dados — significa que precisa de **base legal** para cada uso e de cuidados proporcionais ao risco.

A LGPD (Lei nº 13.709/2018) vale para órgãos públicos e privados e é fiscalizada pela **ANPD** (Autoridade Nacional de Proteção de Dados). Cada instituição tem um **encarregado de dados (DPO)**, o canal para dúvidas e para os pedidos dos cidadãos. Descubra quem é o da sua instituição: você vai precisar dele.$curso$, 1);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Princípios e bases legais: a pergunta que você deve fazer$curso$, 'texto', $curso$Antes de coletar ou usar um dado, faça três perguntas:

1. **Finalidade:** para qual propósito específico e legítimo eu preciso deste dado?
2. **Necessidade:** este é o mínimo necessário para esse propósito?
3. **Base legal:** qual hipótese da LGPD autoriza esse tratamento?

Os princípios da LGPD (art. 6º) incluem ainda **transparência** (o cidadão sabe o que acontece com seus dados), **segurança**, **prevenção**, **não discriminação** e **responsabilização** (a instituição deve demonstrar que cumpre a lei).

**Bases legais** são as hipóteses que autorizam tratar dados. Para o serviço público, as mais usadas são:

- **Cumprimento de obrigação legal ou regulatória** (ex.: registrar o atendimento no sistema oficial);
- **Execução de políticas públicas** previstas em lei (ex.: cadastros do SUS);
- **Tutela da saúde**, em procedimento realizado por profissionais e serviços de saúde (base específica para dados sensíveis de saúde);
- **Consentimento**, quando nenhuma outra base se aplica — livre, informado, específico e destacado para dados sensíveis.

Dois cuidados que a prática exige:

- **Consentimento não é a base padrão do atendimento público.** Coletar CPF e diagnóstico para atender não depende de consentimento: decorre de obrigação legal e da tutela da saúde. Pedir “consentimento” para tudo, além de desnecessário, cria uma falsa ideia de que o cidadão poderia “retirar” dados que a lei manda guardar.
- **Dado coletado para um fim não pode ser reutilizado para outro** sem nova base legal. Uma lista de pacientes montada para agendamento não pode virar lista de divulgação, de pesquisa ou de campanha. Finalidade nova exige base nova — e, em geral, anonimização ou consentimento específico.

Exemplo de nuance importante: o quesito **raça/cor** nos sistemas do SUS é coletado com finalidade legítima de equidade em saúde, prevista em norma do Ministério da Saúde — não é “pergunta proibida”, nem pergunta livre: só se coleta porque há finalidade pública e base legal, e o dado deve ser protegido como sensível.$curso$, 2);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Direitos dos cidadãos: como atender$curso$, 'texto', $curso$A LGPD (art. 18) garante ao titular direitos como: **confirmação** de que seus dados são tratados; **acesso** aos dados; **correção** de dados incompletos ou errados; **anonimização, bloqueio ou eliminação** de dados desnecessários ou tratados em desconformidade; **portabilidade**; **informação sobre compartilhamentos**; e **revogação do consentimento** quando ele foi a base.

Na prática do atendimento:

- **Acesso:** o acesso simplificado deve ser imediato; a declaração completa sobre a origem e os critérios do tratamento tem prazo de **15 dias** (art. 19). Se o pedido chegar a você, registre e encaminhe ao encarregado no mesmo dia — o relógio já está correndo.
- **Correção:** dado errado se corrige com registro do que foi alterado, quando e por quem. Em prontuário, a correção segue as regras do prontuário (adendo, sem apagar o registro original).
- **Eliminação:** nem todo dado pode ser apagado a pedido. A LGPD permite conservar dados para cumprimento de obrigação legal e outras hipóteses do art. 16. O prontuário, por exemplo, tem guarda mínima de **20 anos** (Lei nº 13.787/2018). Nesses casos, explique ao cidadão o motivo legal da conservação.
- **Nunca negue “de boca”.** Pedido de titular se registra, se encaminha e se responde pelo canal oficial.$curso$, 3);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Coleta no atendimento: o que perguntar e como explicar$curso$, 'texto', $curso$Colete apenas o necessário para identificar, contatar e atender com segurança: nome, data de nascimento, CPF/CNS, endereço, telefone, histórico clínico, alergias e medicamentos em uso. Dados de terceiros (familiares, vizinhos) só entram quando forem indispensáveis ao cuidado e com registro do motivo.

Explique sempre, em linguagem simples, **por que** cada dado é pedido:

- “Preciso do seu CPF para registrar o atendimento no sistema do SUS. Seus dados ficam protegidos e são usados só para o seu cuidado.”
- “Preciso saber suas alergias para prescrever com segurança.”
- “Seu telefone serve para avisarmos se houver remarcação.”

**Crianças e adolescentes:** o tratamento de dados de crianças exige **consentimento específico e em destaque de pelo menos um dos pais ou responsável legal** (art. 14), sempre no melhor interesse da criança. Para adolescentes, redobre o cuidado: envolva o responsável conforme a situação e as normas do serviço, explique em linguagem adequada à idade e registre tudo. Em situações de risco (como suspeita de violência), siga os protocolos de proteção e a legislação específica — a proteção da criança vem primeiro, e o registro deve ser feito pelos canais oficiais.$curso$, 4);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Compartilhamento seguro e canais aprovados$curso$, 'texto', $curso$Compartilhar dados de um cidadão é permitido quando há finalidade e base legal — e proibido quando é só curiosidade ou conveniência. Regras práticas:

- Compartilhe **apenas o necessário**, apenas com quem participa do cuidado ou da função que exige o dado;
- Use **canais oficiais e rastreáveis**: sistema interno, e-mail institucional, prontuário eletrônico. **Nunca** WhatsApp pessoal, e-mail pessoal ou redes sociais para dados identificáveis;
- Pedido de familiar por telefone: não informe diagnóstico nem histórico sem autorização do titular ou previsão legal; oriente o canal oficial;
- Pedido de pesquisa: prontuário identificável não se entrega “para estudo”. Pesquisa com dados de saúde segue fluxo próprio (comitê de ética, base legal, preferencialmente dados anonimizados);
- Registre compartilhamentos relevantes: quem acessou, quando e por quê. Rastreabilidade é proteção para o cidadão e para você.

Compartilhar sem necessidade viola a LGPD e pode gerar sanções administrativas da ANPD (advertência, multa, publicização da infração) e responsabilização funcional. Em casos específicos, como revelar segredo profissional sem justa causa, pode haver também consequência penal. Na dúvida, pare e consulte o encarregado.$curso$, 5);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Anonimização e pseudonimização em relatórios$curso$, 'texto', $curso$Relatórios de gestão quase nunca precisam de nomes. Antes de compartilhar qualquer lista ou tabela:

1. **Identifique** os campos que identificam pessoas (nome, CPF, CNS, data de nascimento, endereço, telefone);
2. **Remova ou substitua**: troque por códigos internos sem relação com a identidade, ou agregue em totais e faixas;
3. **Verifique o risco de reidentificação**: em grupos muito pequenos (ex.: “único paciente de 90 anos com doença rara no bairro”), mesmo sem nome a pessoa pode ser reconhecida. Agregue mais;
4. **Prefira estatísticas**: “347 atendimentos por hipertensão em janeiro” comunica o que a gestão precisa, sem expor ninguém.

- **Anonimização:** o dado perde o vínculo com a pessoa de forma irreversível nos meios razoáveis — dado anonimizado sai do alcance da LGPD.
- **Pseudonimização:** o vínculo é substituído por código, mas pode ser revertido com uma chave guardada separadamente — continua sendo dado pessoal e exige proteção.$curso$, 6);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Cenários para decidir$curso$, 'texto', $curso$1. **Pesquisador pede prontuários de 100 pacientes.** Incorreto entregar prontuários identificáveis. Correto: encaminhar ao fluxo institucional de pesquisa, com dados anonimizados sempre que possível.
2. **Chefia pede lista de pacientes com diabetes por WhatsApp.** Incorreto enviar por WhatsApp. Correto: sistema interno ou canal oficial, só com o necessário — e, para gestão, prefira números agregados.
3. **Familiar liga pedindo o diagnóstico do paciente.** Incorreto informar sem autorização. Correto: orientar o canal oficial e a autorização do titular.
4. **Relatório mensal de atendimentos.** Incorreto listar nomes e diagnósticos. Correto: totais por diagnóstico, faixa etária e período.
5. **Paciente pede cópia de todos os seus dados.** Correto: registrar e encaminhar ao encarregado; acesso simplificado imediato e declaração completa em até 15 dias.$curso$, 7);

  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Questionário do Módulo 2', 'questionario', 'Responda às 10 questões. Nota mínima: 7 acertos. Você pode refazer após revisar o conteúdo.', 8) returning id into v_lesson;
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Dado pessoal sensível é aquele que:$curso$, $curso$["Está guardado em papel", "Pode gerar discriminação, como dados de saúde, origem racial e religião", "Pertence a autoridades públicas", "Foi coletado pela internet"]$curso$::jsonb, 1, 1);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Para registrar o atendimento de um paciente no SUS, a base legal típica é:$curso$, $curso$["Consentimento genérico assinado na recepção", "Obrigação legal e tutela da saúde", "Interesse comercial da instituição", "Nenhuma: dado de saúde não precisa de base legal"]$curso$::jsonb, 1, 2);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Uma lista de pacientes criada para agendamento pode ser reutilizada para uma campanha de divulgação?$curso$, $curso$["Sim, porque os dados já foram coletados", "Sim, se a chefia autorizar verbalmente", "Não: finalidade nova exige base legal nova; em geral, anonimização ou consentimento específico", "Sim, desde que enviada por e-mail institucional"]$curso$::jsonb, 2, 3);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Sobre o direito de acesso do titular, a LGPD prevê:$curso$, $curso$["Resposta em até 90 dias", "Acesso simplificado imediato e declaração completa em até 15 dias", "Acesso apenas com ordem judicial", "Acesso somente presencial, sem cópia"]$curso$::jsonb, 1, 4);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um paciente pede a exclusão imediata do prontuário. A conduta correta é:$curso$, $curso$["Apagar na hora, pois o dado é dele", "Negar sem explicação", "Encaminhar ao encarregado e explicar que o prontuário tem guarda legal mínima (20 anos), sem prejuízo dos demais direitos", "Entregar o prontuário original ao paciente"]$curso$::jsonb, 2, 5);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$O tratamento de dados de crianças exige:$curso$, $curso$["Apenas o consentimento verbal da criança", "Consentimento específico e em destaque de pelo menos um dos pais ou responsável legal", "Autorização da ANPD caso a caso", "Nenhum cuidado especial"]$curso$::jsonb, 1, 6);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Qual canal é adequado para enviar dados identificáveis de pacientes entre setores?$curso$, $curso$["WhatsApp pessoal do servidor", "E-mail pessoal", "Sistema interno oficial, com acesso controlado e rastreável", "Grupo de mensagens da equipe"]$curso$::jsonb, 2, 7);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Em um relatório de gestão, a melhor prática é:$curso$, $curso$["Listar nome, CPF e diagnóstico de todos", "Apresentar dados agregados e anonimizados, verificando risco de reidentificação em grupos pequenos", "Enviar a planilha completa e pedir sigilo", "Usar apenas iniciais dos nomes"]$curso$::jsonb, 1, 8);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A diferença entre anonimização e pseudonimização é:$curso$, $curso$["Não há diferença", "Na anonimização o vínculo com a pessoa é irreversível nos meios razoáveis; na pseudonimização ele pode ser revertido com chave", "Pseudonimização dispensa qualquer proteção", "Anonimização é proibida pela LGPD"]$curso$::jsonb, 1, 9);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$O quesito raça/cor nos sistemas do SUS:$curso$, $curso$["É proibido pela LGPD em qualquer hipótese", "Pode ser coletado livremente, sem finalidade", "É coletado com finalidade legítima de equidade e base legal, devendo ser protegido como dado sensível", "Deve ser perguntado apenas a pacientes internados"]$curso$::jsonb, 2, 10);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Leitura complementar e vídeos', 'texto', $curso$**Leituras gratuitas**

- **Introdução à Lei Brasileira de Proteção de Dados Pessoais** (curso gratuito, 10h — EV.G/Enap): https://www.escolavirtual.gov.br/curso/153 — conceitos básicos da LGPD de forma estruturada e certificável.
- **Guia Orientativo: Tratamento de Dados Pessoais pelo Poder Público** (ANPD): https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-poder-publico-anpd-versao-final.pdf/@@display-file/file — a referência oficial da ANPD para órgãos públicos.
- **Guia Orientativo para Definições dos Agentes de Tratamento e do Encarregado** (ANPD): http://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-agentes-de-tratamento-e-encarregado-versao-1-0-defeso-eleitoral.pdf/@@display-file/file — quem é controlador, operador e encarregado (DPO).

**Vídeos**

- **LGPD no Setor Público** (ANPD): https://www.youtube.com/watch?v=tyWsgCReG98 — adequação de órgãos públicos e atuação do encarregado.
- **Transparência Pública e Proteção de Dados: Convergências Possíveis** (CNPD/ANPD): https://www.youtube.com/watch?v=SbQVx9h_qs4 — o equilíbrio entre LAI e LGPD na prática.$curso$, 9);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: LGPD no Setor Público$curso$, 'video', $curso$tyWsgCReG98$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 10);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Transparência Pública e Proteção de Dados: Convergências Possíveis$curso$, 'video', $curso$SbQVx9h_qs4$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 11);

  -- Módulo 3: LAI e Transparência Ativa
  insert into public.modules (course_id, title, position) values (v_course, $curso$LAI e Transparência Ativa$curso$, 3) returning id into v_module;
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$O direito de saber: transparência ativa e passiva$curso$, 'texto', $curso$A Lei de Acesso à Informação (Lei nº 12.527/2011 — LAI) regulamenta o direito constitucional de qualquer pessoa receber informações públicas. A regra é simples: **o acesso é a regra; o sigilo é a exceção** — e toda exceção precisa de fundamento legal.

- **Transparência ativa:** a instituição publica por iniciativa própria, sem esperar pedido: orçamento, licitações e contratos, remuneração de servidores, protocolos de atendimento, horários, estatísticas. É a forma mais eficiente de transparência, porque responde antes de a pergunta ser feita.
- **Transparência passiva:** a instituição responde aos pedidos dos cidadãos, feitos pelo Serviço de Informação ao Cidadão (SIC) — presencialmente ou pela plataforma **Fala.BR**, que concentra pedidos e recursos no âmbito federal e é adotada por muitos entes.

As duas são obrigatórias. Quem publica bem na transparência ativa recebe menos pedidos repetidos e ganha confiança.$curso$, 1);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$O que é público, o que é protegido$curso$, 'texto', $curso$**Informação pública** (divulgue): orçamento e execução de despesas; licitações e contratos; **remuneração individualizada de servidores** (é transparência ativa obrigatória — o STF já decidiu que divulgar nomes e vencimentos de servidores não viola a privacidade, porque são dados de interesse público ligados ao gasto estatal); protocolos e fluxos de atendimento; estatísticas agregadas; atos e decisões administrativas.

**Informação protegida** (não divulgue sem base legal):

- **Informações pessoais** de cidadãos e de servidores fora do contexto funcional (saúde, vida privada, dados de pacientes): proteção de até 100 anos (art. 31 da LAI), em harmonia com a LGPD;
- **Informações classificadas** nos graus reservado, secreto e ultrassecreto, quando a divulgação pode prejudicar a segurança da sociedade ou do Estado;
- Informações cuja divulgação comprometa investigações ou a segurança de pessoas.

**O equilíbrio LAI × LGPD não é “uma lei vence a outra”.** A técnica correta é: entregue a informação pública **tarjando ou anonimizando** os dados pessoais que ela contenha. Exemplo: o relatório de atendimentos é público; os nomes dos pacientes, não. Entrega-se o relatório com os dados agregados. E lembre: remuneração de servidor é pública, mas o prontuário de saúde desse mesmo servidor é pessoal e protegido. O que decide é a **natureza da informação**, não a pessoa.$curso$, 2);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Prazos e fluxo do pedido$curso$, 'texto', $curso$1. **Receba e registre** o pedido no sistema (SIC/Fala.BR ou protocolo institucional) e **emita o número de protocolo** — pedido sem registro é pedido perdido.
2. Se a informação já estiver disponível, o acesso deve ser **imediato**.
3. Não sendo possível o acesso imediato, responda em até **20 dias corridos**, contados do protocolo.
4. Havendo justificativa expressa, o prazo pode ser **prorrogado uma única vez por 10 dias** — e o cidadão deve ser comunicado da prorrogação e do motivo.
5. Encaminhe ao setor que detém a informação com prazo interno menor que o legal, para sobrar margem de revisão.
6. **Documente cada etapa**: quem recebeu, quem respondeu, quando e com qual fundamento. Rastreabilidade protege o cidadão e o servidor.

Descumprir prazos e negar informação sem fundamento expõe o servidor a responsabilização administrativa e a instituição a recursos e ações judiciais. Prazo de LAI é obrigação legal, não meta interna.$curso$, 3);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Como escrever uma boa resposta$curso$, 'texto', $curso$Uma resposta de LAI deve ser **clara, completa e verificável**:

- Comece respondendo diretamente à pergunta, em 2 ou 3 linhas;
- Entregue exatamente o que foi pedido — nem menos, nem um despejo de dados sem organização;
- Use **linguagem cidadã**: troque “hipertensão arterial sistêmica” por “pressão alta”; “anamnese” por “entrevista sobre o histórico do paciente”;
- Organize com títulos, listas e tabelas quando ajudar;
- **Cite a fonte e a data de extração** (“dados do sistema X, extraídos em 03/02/2026, referentes a janeiro de 2026”);
- Se parte da informação for protegida, entregue o restante e explique o que foi tarjado e por quê.

Teste final: leia a resposta em voz alta. Se você tropeçou, o cidadão também vai tropeçar. Simplifique.$curso$, 4);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Negativa fundamentada e recurso$curso$, 'texto', $curso$Negar um pedido é permitido apenas com **fundamento legal específico**. Uma negativa correta:

1. Identifica o motivo legal (informação pessoal protegida, sigilo classificado, risco à segurança);
2. Cita o dispositivo da lei (ex.: “art. 31 da Lei nº 12.527/2011”);
3. Explica em linguagem clara por que aquele fundamento se aplica ao caso;
4. Entrega a parte pública da informação, se houver (acesso parcial);
5. **Informa o caminho do recurso**: o cidadão pode recorrer, em geral no prazo de 10 dias, à autoridade superior, e as instâncias seguintes variam conforme o ente (no âmbito federal, CGU e, depois, a Comissão Mista de Reavaliação de Informações).

Nunca responda apenas “não posso” ou “não tenho”. E atenção: dizer que a informação **não existe** também é uma resposta formal — só a use depois de verificar de fato nos sistemas e arquivos, registrando a busca feita.$curso$, 5);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Dados abertos e Portal da Transparência$curso$, 'texto', $curso$**Dados abertos** são informações públicas em formato digital reutilizável (CSV, JSON, planilhas), sem restrição de acesso, para que qualquer pessoa possa analisar, cruzar e reutilizar — cidadãos, pesquisadores, jornalistas e a própria gestão. A política federal de dados abertos é regida pelo Decreto nº 8.777/2016, e o catálogo nacional fica em **dados.gov.br**.

Para publicar bem no Portal da Transparência e no site institucional:

- Confirme que a informação é pública e não contém dados pessoais;
- Publique em formato reutilizável (planilha/CSV), não só imagem ou PDF escaneado;
- Dê título claro, descrição, **data de atualização** e responsável;
- Organize por temas (saúde, finanças, atendimento) e facilite a busca;
- **Atualize**: dado desatualizado publicado como atual é pior do que dado ausente — ele induz o cidadão ao erro.

Transparência ativa bem feita reduz pedidos repetidos, diminui retrabalho e aumenta a confiança na instituição. É investimento, não custo.$curso$, 6);

  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Questionário do Módulo 3', 'questionario', 'Responda às 10 questões. Nota mínima: 7 acertos. Você pode refazer após revisar o conteúdo.', 7) returning id into v_lesson;
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Na LAI, a regra geral é:$curso$, $curso$["Sigilo é a regra; acesso é exceção", "Acesso é a regra; sigilo é exceção fundamentada em lei", "Só servidores podem pedir informações", "Informação pública só existe com autorização judicial"]$curso$::jsonb, 1, 1);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Transparência ativa significa:$curso$, $curso$["Responder pedidos em 20 dias", "Publicar informações por iniciativa própria, sem esperar pedido", "Publicar apenas o que a imprensa pede", "Manter um mural interno de avisos"]$curso$::jsonb, 1, 2);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A remuneração individualizada de um servidor público:$curso$, $curso$["É dado pessoal sigiloso e nunca pode ser divulgada", "É informação pública, de divulgação obrigatória na transparência ativa", "Só pode ser divulgada com consentimento do servidor", "Só pode ser divulgada em faixas genéricas"]$curso$::jsonb, 1, 3);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Recebido um pedido de informação, o prazo legal de resposta (quando o acesso imediato não é possível) é de:$curso$, $curso$["5 dias úteis", "20 dias corridos, prorrogáveis uma vez por 10 dias com justificativa expressa", "30 dias úteis, sem prorrogação", "60 dias corridos"]$curso$::jsonb, 1, 4);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um pedido pede a lista de nomes de pacientes atendidos no mês. A resposta correta é:$curso$, $curso$["Entregar a lista completa, pois a LAI manda divulgar tudo", "Negar tudo sem explicação", "Entregar os dados agregados (quantidades por diagnóstico/período) e fundamentar a proteção dos dados pessoais", "Entregar apenas os nomes, sem diagnósticos"]$curso$::jsonb, 2, 5);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Uma negativa de acesso válida deve:$curso$, $curso$["Dizer apenas “informação sigilosa”", "Citar o fundamento legal, explicar a aplicação ao caso, entregar a parte pública se houver e indicar o recurso", "Ser feita por telefone, sem registro", "Alegar falta de tempo da equipe"]$curso$::jsonb, 1, 6);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Dados abertos são:$curso$, $curso$["Qualquer arquivo publicado em PDF", "Informações públicas em formato digital reutilizável, sem restrição de acesso", "Dados internos compartilhados entre setores", "Informações sigilosas com acesso controlado"]$curso$::jsonb, 1, 7);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Ao responder um pedido, citar fonte e data de extração dos dados serve para:$curso$, $curso$["Enfeitar a resposta", "Tornar a resposta verificável e confiável", "Cumprir uma exigência de formatação", "Evitar que o cidadão recorra"]$curso$::jsonb, 1, 8);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$As informações pessoais têm, pela LAI, proteção de acesso restrito por até:$curso$, $curso$["5 anos", "25 anos", "100 anos", "2 anos"]$curso$::jsonb, 2, 9);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Se a informação pedida não existe na instituição, você deve:$curso$, $curso$["Inventar uma resposta aproximada", "Ignorar o pedido", "Verificar nos sistemas e arquivos, registrar a busca e responder formalmente que a informação não existe", "Pedir ao cidadão que prove que ela existe"]$curso$::jsonb, 2, 10);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Leitura complementar e vídeos', 'texto', $curso$**Leituras gratuitas**

- **Acesso à Informação** (curso gratuito, 25h — EV.G/Enap): https://www.escolavirtual.gov.br/curso/76/SEAF — capacita para atender pedidos de acesso à informação.
- **Lei nº 12.527/2011 (LAI) — texto integral** (Planalto): http://www.planalto.gov.br/ccivil_03/_Ato2011-2014/2011/Lei/L12527.htm — fonte primária para prazos e hipóteses de sigilo.
- **Fala.BR — Plataforma Integrada de Ouvidoria e Acesso à Informação** (CGU): https://falabr.cgu.gov.br/ — canal oficial de pedidos e recursos.
- **Dados abertos — publicações e orientações** (Portal Brasileiro de Dados Abertos/CGU): https://dados.gov.br/dados/conteudo/publicacoes

**Vídeos**

- **LAI: Qualidade no Atendimento ao Pedido de Acesso à Informação** (CGU): https://www.youtube.com/watch?v=G7Milrp_ahE
- **Treinamento Fala.BR — Módulo Acesso à Informação** (CGU): https://www.youtube.com/watch?v=L-HWfZHupJI$curso$, 8);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: LAI: Qualidade no Atendimento ao Pedido de Acesso à Informação$curso$, 'video', $curso$G7Milrp_ahE$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 9);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Treinamento Fala.BR — Módulo Acesso à Informação$curso$, 'video', $curso$L-HWfZHupJI$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 10);

  -- Módulo 4: Novas Tecnologias e Eficiência
  insert into public.modules (course_id, title, position) values (v_course, $curso$Novas Tecnologias e Eficiência$curso$, 4) returning id into v_module;
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Transformação digital: mudar o trabalho, não só o equipamento$curso$, 'texto', $curso$Transformação digital não é trocar papel por tela mantendo o mesmo processo lento. É **redesenhar o trabalho** com tecnologia para atender melhor: menos filas, menos retrabalho, menos erro de digitação, mais tempo para as pessoas.

No Brasil, esse movimento tem marcos legais que você deve conhecer:

- **Lei de Governo Digital (Lei nº 14.129/2021):** serviços públicos digitais, compartilhamento de dados entre órgãos para o cidadão não precisar entregar o mesmo documento várias vezes, e a conta **gov.br** como identidade digital do cidadão;
- **Lei nº 14.063/2020:** assinaturas eletrônicas em interações com o poder público (veja a Aula 4.3);
- **Estratégia de Governo Digital:** metas de digitalização e interoperabilidade entre sistemas.

Exemplo prático: antes, o cidadão ia à unidade só para marcar uma consulta e voltava no dia do atendimento. Com agendamento on-line e confirmação por mensagem, ele resolve de casa, a unidade organiza a agenda e as faltas diminuem. A tecnologia entrou — mas quem fez a diferença foi o processo redesenhado.$curso$, 1);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Ferramentas colaborativas e organização do trabalho$curso$, 'texto', $curso$Suítes como Microsoft 365 e Google Workspace permitem editar documentos em conjunto, em tempo real, com histórico de versões — acabando com o vai-e-vem de anexos (“relatório_final_v7_AGORA_VAI.docx”).

Boas práticas:

- Trabalhe na **nuvem institucional**, nunca em contas pessoais para dados de trabalho (Módulo 1);
- Use **planilhas** para organizar dados com filtros e validações, em vez de textos soltos — isso prepara o terreno para o Módulo 5;
- Dê nomes claros aos arquivos e pastas (data + assunto + versão), para qualquer colega encontrar depois;
- Compartilhe por **link com permissão** (visualizar/editar), não por anexo solto, e revise quem tem acesso quando alguém muda de setor;
- Em reuniões virtuais: teste áudio e vídeo antes, escolha local silencioso, seja pontual e registre decisões em ata ou documento compartilhado.$curso$, 2);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Assinatura eletrônica e documentos digitais$curso$, 'texto', $curso$Assinar digitalmente elimina impressão, deslocamento e extravio — com validade jurídica. A Lei nº 14.063/2020 organiza as assinaturas eletrônicas em três níveis:

- **Simples:** identifica o signatário por meios básicos (ex.: login e senha);
- **Avançada:** usa certificados não emitidos pela ICP-Brasil ou outro meio que comprove autoria e integridade — a assinatura da conta **gov.br** (níveis prata e ouro) é gratuita e amplamente aceita;
- **Qualificada:** usa certificado ICP-Brasil, o nível mais alto, exigido em atos específicos.

Cuidados: confira o documento **antes** de assinar; proteja suas credenciais (assinatura é ato pessoal e intransferível — nunca assine “pelo colega” nem empreste seu acesso); e verifique assinaturas recebidas nas ferramentas oficiais de validação. Sistemas como o **SEI** (Sistema Eletrônico de Informações), usado em muitos órgãos, organizam processos administrativos digitais com trâmite rastreável.$curso$, 3);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Inteligência artificial: aliada com limites$curso$, 'texto', $curso$Inteligência artificial (IA) é um conjunto de técnicas que reconhece padrões em dados para gerar textos, resumos, classificações e previsões. Ela **não** é um robô que decide por você, nem é infalível: pode errar com convicção (as chamadas “alucinações”), reproduzir vieses dos dados e inventar referências.

**Usos que ajudam no serviço público:**

- Rascunhar e revisar textos administrativos (ofícios, respostas-padrão) — sempre com revisão humana;
- Resumir documentos longos para triagem;
- Chatbots para perguntas frequentes, liberando servidores para casos complexos;
- Apoio à organização de filas, agendas e estoques.

**Limites inegociáveis:**

- **Nunca insira dados pessoais ou sensíveis** de cidadãos em ferramentas públicas de IA. Use apenas ferramentas aprovadas pela instituição;
- **Verifique tudo** o que a IA produzir antes de usar: números, leis citadas, nomes. A responsabilidade pelo documento final é sua, não da ferramenta;
- **Decisões que afetam direitos** (benefícios, prioridades de atendimento, diagnósticos) exigem decisão humana responsável. A LGPD (art. 20) garante ao titular o direito de pedir **revisão de decisões tomadas unicamente por tratamento automatizado**;
- **Transparência:** o cidadão tem direito de saber quando está interagindo com um sistema automatizado.

Regra de bolso: IA rascunha, você decide e assina.$curso$, 4);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Atendimento digital e acessibilidade$curso$, 'texto', $curso$Canais digitais bem desenhados atendem o cidadão 24 horas: agendamento on-line, consulta de resultados e protocolos, respostas documentadas por e-mail e chatbots para dúvidas simples. Mas canal digital que exclui não é avanço: é barreira nova.

**Acessibilidade é direito** (Lei Brasileira de Inclusão — Lei nº 13.146/2015) e requisito de governo digital. Na prática:

- Textos com linguagem clara e estrutura simples (títulos, listas);
- Imagens com descrição textual; vídeos com legenda;
- Contraste e tamanho de fonte adequados; navegação por teclado;
- Alternativa presencial ou telefônica para quem não usa canais digitais — inclusão digital não pode virar exclusão de quem mais precisa do serviço público.

O modelo de acessibilidade do governo federal (eMAG), alinhado às diretrizes internacionais WCAG, é a referência para sites e sistemas públicos.$curso$, 5);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Medir para melhorar$curso$, 'texto', $curso$Transformação digital sem medição vira opinião. Acompanhe poucos indicadores, com regularidade:

- **Tempo de atendimento** (da chegada à conclusão) e **tempo de espera**;
- **Retrabalho e erros** (cadastros corrigidos, documentos devolvidos);
- **Satisfação do cidadão** (pergunta simples ao final do atendimento);
- **Uso dos canais digitais** (quantos agendamentos vieram do on-line, quantas faltas caíram).

Compare antes e depois de cada mudança e compartilhe os resultados com a equipe. Melhorar não é fazer mais tarefas: é fazer as tarefas certas com menos esforço e menos erro. E lembre: indicadores só são confiáveis se os dados forem de qualidade — tema do próximo módulo.$curso$, 6);

  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Questionário do Módulo 4', 'questionario', 'Responda às 10 questões. Nota mínima: 7 acertos. Você pode refazer após revisar o conteúdo.', 7) returning id into v_lesson;
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Transformação digital no serviço público significa, principalmente:$curso$, $curso$["Comprar computadores novos", "Redesenhar processos com tecnologia para atender melhor, com menos erros e filas", "Digitalizar todos os papéis sem mudar o processo", "Substituir servidores por sistemas"]$curso$::jsonb, 1, 1);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A Lei de Governo Digital (Lei nº 14.129/2021) prevê, entre outras coisas:$curso$, $curso$["O fim do atendimento presencial", "Serviços digitais e compartilhamento de dados entre órgãos, com a conta gov.br como identidade digital", "A obrigatoriedade de redes sociais para órgãos", "A extinção dos portais de transparência"]$curso$::jsonb, 1, 2);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Sobre a assinatura eletrônica da conta gov.br, é correto afirmar:$curso$, $curso$["Não tem validade jurídica", "É gratuita nos níveis prata e ouro e é uma assinatura avançada amplamente aceita", "Só pode ser usada por empresas", "Substitui a senha do servidor"]$curso$::jsonb, 1, 3);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Assinar um documento “pelo colega”, com a credencial dele:$curso$, $curso$["É permitido se houver confiança", "É proibido: assinatura é ato pessoal e intransferível, e o registro fica em nome de quem assinou", "É permitido em urgências", "É permitido se o documento for simples"]$curso$::jsonb, 1, 4);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Ao usar uma ferramenta pública de IA generativa, você deve:$curso$, $curso$["Colar prontuários para resumir mais rápido", "Nunca inserir dados pessoais ou sensíveis; usar apenas ferramentas aprovadas e verificar o resultado", "Confiar nas referências legais citadas pela IA", "Deixar a IA decidir prioridades de atendimento"]$curso$::jsonb, 1, 5);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A LGPD, no art. 20, garante ao cidadão:$curso$, $curso$["O direito de usar qualquer IA do órgão", "O direito de pedir revisão de decisões tomadas unicamente por tratamento automatizado", "O direito de apagar sistemas do governo", "O direito de atendimento exclusivamente por robôs"]$curso$::jsonb, 1, 6);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Acessibilidade digital em serviços públicos:$curso$, $curso$["É um luxo para quando sobrar orçamento", "É direito garantido pela Lei Brasileira de Inclusão e requisito de governo digital", "Significa apenas aumentar a fonte do site", "É responsabilidade exclusiva do cidadão"]$curso$::jsonb, 1, 7);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um bom indicador de eficiência do atendimento digital é:$curso$, $curso$["Número de computadores do setor", "Tempo de espera e taxa de faltas em agendamentos, comparados antes e depois da mudança", "Quantidade de reuniões realizadas", "Tamanho dos arquivos salvos"]$curso$::jsonb, 1, 8);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Ao compartilhar um documento de trabalho com a equipe, a melhor prática é:$curso$, $curso$["Enviar anexos sucessivos por e-mail pessoal", "Compartilhar na nuvem institucional com permissões definidas e revisar acessos quando alguém muda de setor", "Publicar o link aberto para qualquer pessoa", "Salvar em pen drive e emprestar"]$curso$::jsonb, 1, 9);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um chatbot de atendimento deve:$curso$, $curso$["Esconder que é um sistema automatizado", "Responder dúvidas frequentes e ser transparente sobre ser automatizado, com caminho para atendimento humano", "Tomar decisões sobre benefícios", "Pedir dados sensíveis para “agilizar”"]$curso$::jsonb, 1, 10);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Leitura complementar e vídeos', 'texto', $curso$**Leituras gratuitas**

- **Inteligência Artificial no Contexto do Serviço Público** (curso gratuito, 20h — EV.G/Enap): https://www.escolavirtual.gov.br/curso/377 — aplicações, limites e cuidados éticos da IA no setor público.
- **Passo a passo utilizando o Assinador gov.br** (gov.br): https://www.gov.br/capes/pt-br/acesso-a-informacao/sei/assinador-gov.br — como assinar documentos com a conta gov.br.
- **eMAG — Modelo de Acessibilidade em Governo Eletrônico**: https://emag.governoeletronico.gov.br/ — referência oficial de acessibilidade digital.

**Vídeos**

- **Como assinar documentos digitais com o app GOV.BR?** (gov.br/ITI): https://www.youtube.com/watch?v=dE_hy6sbe9Q
- **Seminário IA para o Desenvolvimento Nacional: colocando o PBIA em ação** (Enap): https://youtube.com/live/GVCZsV9viqc — o Plano Brasileiro de Inteligência Artificial e suas aplicações em políticas públicas.$curso$, 8);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Como assinar documentos digitais com o app GOV.BR?$curso$, 'video', $curso$dE_hy6sbe9Q$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 9);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Seminário IA para o Desenvolvimento Nacional: colocando o PBIA em ação$curso$, 'video', $curso$GVCZsV9viqc$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 10);

  -- Módulo 5: Papel, Qualidade e Consolidação da Informação
  insert into public.modules (course_id, title, position) values (v_course, $curso$Papel, Qualidade e Consolidação da Informação$curso$, 5) returning id into v_module;
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$O papel da informação: do atendimento à decisão$curso$, 'texto', $curso$Informação não é “papelada”: é a memória do serviço público. Cada registro que você faz cumpre pelo menos quatro papéis:

1. **Cuidado:** o próximo profissional que atender aquele cidadão vai decidir com base no que você registrou. Registro incompleto ou errado vira risco clínico e retrabalho.
2. **Gestão:** escalas, estoques, filas e orçamentos são planejados a partir dos dados registrados. Sem dado confiável, a gestão decide no escuro.
3. **Financiamento e prestação de contas:** no SUS, produção registrada e consistente sustenta repasses, metas e auditorias. Atendimento feito e não registrado, para o sistema, não existiu.
4. **Controle social e direitos:** é a partir dos registros que o cidadão exerce direitos (Módulos 2 e 3), que conselhos de saúde fiscalizam e que a sociedade avalia políticas públicas.

Pense no dado como uma **corrente**: coleta → registro → consolidação → análise → decisão → novo atendimento. Se um elo falha, todos os seguintes herdam o erro. O seu registro é o primeiro elo — e o mais importante.$curso$, 1);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Qualidade da informação: as dimensões que importam$curso$, 'texto', $curso$Qualidade da informação é o grau em que os dados estão aptos para o uso pretendido. As dimensões práticas são:

- **Completude:** os campos necessários estão preenchidos? (ex.: endereço e telefone atualizados para contato);
- **Consistência:** os dados fazem sentido entre si? (ex.: data de nascimento compatível com a idade; sexo compatível com o procedimento);
- **Unicidade:** cada pessoa aparece uma única vez? (sem cadastros duplicados);
- **Tempestividade:** o registro foi feito no tempo certo? (atendimento registrado dias depois distorce filas, estoques e indicadores);
- **Exatidão:** o dado corresponde à realidade? (o que está no sistema é o que aconteceu);
- **Validade:** o dado segue as regras do sistema? (códigos corretos, formatos aceitos, sem “atalhos” como preencher campo obrigatório com informação inventada).

**Atalhos que destroem a qualidade:** preencher campo obrigatório com “999”, copiar o cadastro de outra pessoa, registrar atendimento que não ocorreu, deixar para “lançar tudo no fim do mês”. Cada atalho vira erro em indicador, em repasse e, no limite, em decisão sobre pessoas reais.$curso$, 2);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Coleta e registro: fazer certo da primeira vez$curso$, 'texto', $curso$1. **Pergunte uma vez, use muitas:** se o dado já existe no cadastro, confirme e atualize — não crie outro registro.
2. **Confira na fonte:** documento de identidade, Cartão Nacional de Saúde (CNS), comprovante de residência. Nome completo, data de nascimento e nome da mãe são os campos que mais ajudam a identificar a pessoa certa.
3. **Atualize a cada contato:** telefone e endereço mudam; um cadastro desatualizado é uma busca ativa que falha.
4. **Registre no ato ou no mesmo turno:** memória falha; registro tardio perde detalhe e tempestividade.
5. **Use os códigos oficiais** (procedimentos, diagnósticos, ocupações) em vez de texto livre quando o sistema oferece tabela: código padronizado é o que permite consolidar depois.
6. **Leia antes de salvar:** 10 segundos de conferência evitam horas de correção.$curso$, 3);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Duplicidades e consolidação de cadastros$curso$, 'texto', $curso$Cadastro duplicado é o mesmo cidadão registrado duas ou mais vezes — com grafias diferentes, documentos trocados ou cadastros criados em unidades distintas. Consequências: histórico fragmentado (risco ao cuidado), contagem inflada de população, indicadores errados e dificuldade de localizar a pessoa.

**Como evitar:**

- Antes de cadastrar, **pesquise** por CPF, CNS, nome + data de nascimento e nome da mãe;
- Encontrou cadastro parecido? Confirme com o cidadão e **atualize o existente** em vez de criar outro;
- Use o **CNS definitivo** como chave sempre que possível — ele foi feito para identificar unicamente o usuário do SUS.

**Como consolidar (unificar) duplicidades:**

1. Identifique os registros duplicados (relatórios do sistema e conferência manual dos campos-chave);
2. Escolha o registro **mestre** (o mais completo e correto) e migre para ele as informações válidas dos demais;
3. Registre a unificação conforme o procedimento do sistema (no e-SUS APS, por exemplo, há rotinas próprias de unificação de cadastros), sem apagar histórico de atendimentos;
4. Comunique a equipe: a partir dali, todos usam o registro mestre.

Consolidação não é “apagar o que sobra”: é reunir, com critério e registro, o que estava espalhado — preservando a história do cidadão.$curso$, 4);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Da consolidação ao indicador: transformar registro em decisão$curso$, 'texto', $curso$Consolidar é juntar dados de várias fontes e períodos para enxergar o conjunto: atendimentos por mês, cobertura de vacinação por bairro, tempo de espera por especialidade. Para consolidar bem:

- **Defina a pergunta antes da tabela:** “quais bairros têm menor cobertura?” orienta quais dados juntar e como agrupar;
- **Use definições consistentes:** o mesmo conceito, o mesmo período, a mesma fonte em todas as comparações. Indicador que muda de definição a cada mês não mostra tendência — mostra ruído;
- **Confira totais e estranhezas:** soma que não fecha, salto inexplicável, zero onde sempre houve movimento — investigue antes de divulgar;
- **Documente a consolidação:** fonte, data de extração, filtros e responsáveis (o mesmo cuidado das respostas da LAI, no Módulo 3);
- **Proteja as pessoas:** consolide com dados agregados e anonimizados (Módulo 2). Indicador bom não precisa de nome de ninguém.

Indicadores simples e poderosos para começar: cobertura (quem foi alcançado ÷ quem deveria ser), oportunidade (tempo entre solicitação e atendimento), completude de cadastro (percentual de registros com telefone válido) e duplicidade (cadastros duplicados identificados por mês). Meça, compare no tempo e aja sobre o que o número revela.$curso$, 5);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, $curso$Governança da informação no seu setor$curso$, 'texto', $curso$Qualidade não se sustenta por esforço individual isolado; precisa de rotina:

- **Responsável definido:** alguém (ou uma dupla) cuida da qualidade dos registros do setor e recebe as dúvidas;
- **Conferência periódica:** uma revisão mensal simples — campos vazios, duplicidades novas, registros atrasados — com correção registrada;
- **Padrões combinados:** como preencher os campos que mais geram erro, onde ficam os códigos oficiais, qual o prazo interno de registro;
- **Devolutiva:** mostre à equipe, com exemplos reais e sem exposição de cidadãos, como um erro de registro afetou um relatório ou um atendimento. Quem vê o efeito, cuida da causa;
- **Melhoria contínua:** cada erro recorrente vira ajuste de processo (um lembrete no sistema, uma conferência a mais, um treinamento curto).

Informação de qualidade é um bem coletivo: ela nasce no seu registro, atravessa a consolidação e volta como decisão melhor para o cidadão que você atende.$curso$, 6);

  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Questionário do Módulo 5', 'questionario', 'Responda às 10 questões. Nota mínima: 7 acertos. Você pode refazer após revisar o conteúdo.', 7) returning id into v_lesson;
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$O papel da informação registrada no atendimento inclui:$curso$, $curso$["Apenas cumprir burocracia", "Sustentar o cuidado, a gestão, o financiamento e o controle social", "Substituir a conversa com o cidadão", "Servir somente para auditorias externas"]$curso$::jsonb, 1, 1);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um cadastro sem telefone atualizado falha principalmente em qual dimensão da qualidade?$curso$, $curso$["Unicidade", "Completude", "Tempestividade", "Validade"]$curso$::jsonb, 1, 2);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um atendimento registrado duas semanas depois do fato compromete sobretudo:$curso$, $curso$["A tempestividade dos dados", "A confidencialidade", "A assinatura digital", "O backup"]$curso$::jsonb, 0, 3);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Antes de criar um novo cadastro de cidadão, você deve:$curso$, $curso$["Cadastrar logo para não formar fila", "Pesquisar por CPF, CNS, nome e data de nascimento para não duplicar", "Pedir ao cidadão que volte com mais documentos", "Criar o cadastro com nome abreviado"]$curso$::jsonb, 1, 4);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$A chave feita para identificar unicamente o usuário do SUS é:$curso$, $curso$["O número do prontuário de papel", "O Cartão Nacional de Saúde (CNS)", "O telefone celular", "O número do atendimento do dia"]$curso$::jsonb, 1, 5);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Ao consolidar cadastros duplicados, a conduta correta é:$curso$, $curso$["Apagar o cadastro mais antigo sem conferir", "Escolher o registro mestre, migrar as informações válidas, preservar o histórico e registrar a unificação", "Manter os dois e usar ora um, ora outro", "Criar um terceiro cadastro “definitivo”"]$curso$::jsonb, 1, 6);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Preencher campo obrigatório com “999” para conseguir salvar é:$curso$, $curso$["Um atalho aceitável", "Uma prática que destrói a validade e a exatidão dos dados", "Recomendado em dias de movimento", "Obrigatório quando o cidadão não sabe a informação"]$curso$::jsonb, 1, 7);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Para comparar indicadores entre meses com confiabilidade, é essencial:$curso$, $curso$["Mudar a definição conforme o resultado", "Manter conceito, período e fonte consistentes, documentando a extração", "Usar apenas os meses com melhores números", "Arredondar todos os valores"]$curso$::jsonb, 1, 8);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Um indicador de cobertura é calculado como:$curso$, $curso$["Total de atendimentos ÷ total de servidores", "Pessoas alcançadas ÷ pessoas que deveriam ser alcançadas", "Orçamento ÷ número de unidades", "Erros ÷ acertos"]$curso$::jsonb, 1, 9);
  insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
  values (v_lesson, $curso$Ao consolidar dados para um relatório, você deve:$curso$, $curso$["Incluir nomes para dar credibilidade", "Usar dados agregados e anonimizados, conferindo totais e registrando fonte e data", "Enviar a base completa e pedir sigilo", "Publicar primeiro e conferir depois"]$curso$::jsonb, 1, 10);
  insert into public.lessons (module_id, title, kind, body, position)
  values (v_module, 'Leitura complementar e vídeos', 'texto', $curso$**Leituras gratuitas**

- **Nota Técnica — Relatório de Inconsistência de Cadastros Individuais** (SISAB/Ministério da Saúde): https://sisab.saude.gov.br/resource/file/nota_tecnica_inconsistencia_cadastro_individual_200212.pdf — como identificar e corrigir inconsistências e duplicidades na Atenção Primária.
- **Manual do e-SUS APS — Cadastro Individual/Cidadão (PEC)** (Ministério da Saúde): https://sisaps.saude.gov.br/sistemas/esusaps/docs/manual/PEC/PEC_03_cidadao — preenchimento correto do cadastro do cidadão.
- **E-book Educa e-SUS APS — Trilha 1** (Ministério da Saúde/UFMG): https://repositorio.ufmg.br/bitstream/1843/67734/1/ESAPS_Trilha1_Curso3.pdf — uso do e-SUS APS e importância do registro qualificado.

**Vídeos**

- **Versão 5.2 do PEC e-SUS APS** (Ministério da Saúde): https://www.youtube.com/watch?v=dEksM3STiUE — recursos do prontuário eletrônico.
- **Live Conasems/DATASUS/Saps — ConecteSUS Profissional**: https://www.youtube.com/watch?v=dmkW2TC1NM8 — como profissionais acessam informações consolidadas de saúde.$curso$, 8);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Versão 5.2 do PEC e-SUS APS$curso$, 'video', $curso$dEksM3STiUE$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 9);
  insert into public.lessons (module_id, title, kind, youtube_id, body, position)
  values (v_module, $curso$Vídeo: Live Conasems/DATASUS/Saps — ConecteSUS Profissional$curso$, 'video', $curso$dmkW2TC1NM8$curso$, 'Vídeo complementar de fonte oficial. Assista e relacione com as aulas do módulo.', 10);

  raise notice 'Curso carregado como rascunho: % módulos.', 6;
end $$;
