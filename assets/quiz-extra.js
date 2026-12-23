// Banco complementar do AVA (22/12/2026): completa cada questionário de módulo
// para 18 questões (10 do banco + 8 daqui), nota mínima 6,0. SQL de migração
// para o banco em supabase/migracao-ava-questoes.sql — quando rodado, apagar
// as questões daqui para não duplicar.
export const EXTRA_QUESTIONS = {
  1: [ // Segurança da Informação
    { question: "Ao receber um e-mail urgente pedindo sua senha do sistema, a atitude correta é:", options: ["Responder rapidamente para não bloquear o acesso", "Não clicar, não informar a senha e avisar o setor de TI", "Encaminhar para os colegas confirmarem", "Clicar no link, mas não digitar nada"], correct_index: 1 },
    { question: "A autenticação em dois fatores (2FA) protege porque:", options: ["Deixa a senha mais curta", "Exige algo que você sabe e algo que você tem", "Dispensa o uso de senha", "Funciona apenas em computadores novos"], correct_index: 1 },
    { question: "Um pendrive encontrado no estacionamento do órgão deve ser:", options: ["Conectado para identificar o dono", "Entregue ao setor de TI sem ser conectado", "Formatado e reutilizado", "Guardado na gaveta"], correct_index: 1 },
    { question: "Manter o sistema e os programas atualizados serve principalmente para:", options: ["Deixar o computador mais bonito", "Corrigir falhas de segurança conhecidas", "Aumentar o espaço em disco", "Trocar a senha automaticamente"], correct_index: 1 },
    { question: "Ao sair da sua mesa, mesmo por poucos minutos, você deve:", options: ["Deixar a tela aberta para agilizar a volta", "Bloquear a tela do computador", "Pedir a um colega para olhar", "Fechar apenas o navegador"], correct_index: 1 },
    { question: "Compartilhar sua senha com um colega de confiança é:", options: ["Aceitável em dias de muito trabalho", "Permitido se ele for do mesmo setor", "Nunca aceitável: a senha é pessoal e intransferível", "Obrigatório quando você sai de férias"], correct_index: 2 },
    { question: "O backup (cópia de segurança) dos arquivos de trabalho serve para:", options: ["Substituir o antivírus", "Recuperar os dados em caso de falha, erro ou ataque", "Acelerar a internet", "Dispensar o salvamento no sistema oficial"], correct_index: 1 },
    { question: "Um link encurtado recebido por mensagem, sem contexto, deve ser tratado como:", options: ["Seguro, pois é curto", "Suspeito até confirmar a origem por outro canal", "Obrigatório de abrir", "Seguro se vier de número conhecido"], correct_index: 1 },
  ],
  2: [ // LGPD
    { question: "Na LGPD, dado pessoal é:", options: ["Apenas o CPF", "Informação relacionada a pessoa natural identificada ou identificável", "Somente dados de saúde", "Qualquer dado do órgão público"], correct_index: 1 },
    { question: "Dado pessoal sensível inclui, por exemplo:", options: ["Nome e cargo do servidor", "Dados de saúde e convicção religiosa", "Endereço do órgão", "Telefone institucional"], correct_index: 1 },
    { question: "O princípio da finalidade na LGPD significa que os dados devem ser:", options: ["Guardados para sempre", "Usados apenas para o propósito informado na coleta", "Compartilhados com todos os setores", "Coletados o máximo possível"], correct_index: 1 },
    { question: "Ao atender um cidadão, pedir dados além do necessário para o serviço:", options: ["É boa prática de prevenção", "Fere o princípio da necessidade (minimização)", "É exigido pela LGPD", "Não tem relação com a LGPD"], correct_index: 1 },
    { question: "O encarregado pelo tratamento de dados pessoais (DPO) é:", options: ["O servidor mais antigo do setor", "O canal de comunicação entre controlador, titulares e a ANPD", "Quem digita os dados no sistema", "Um cargo apenas de empresas privadas"], correct_index: 1 },
    { question: "Um vazamento de dados pessoais no órgão deve ser:", options: ["Escondido para não gerar pânico", "Comunicado internamente de imediato, para avaliação e eventual aviso à ANPD e aos titulares", "Resolvido apenas trocando a senha", "Ignorado se forem poucos dados"], correct_index: 1 },
    { question: "Enviar uma planilha com dados de pacientes para o e-mail pessoal para trabalhar em casa é:", options: ["Permitido, pois é para trabalhar", "Tratamento sem base e sem segurança: não deve ser feito", "Obrigatório em home office", "Permitido se apagar depois"], correct_index: 1 },
    { question: "O titular dos dados tem direito de:", options: ["Acessar e corrigir seus dados pessoais tratados pelo órgão", "Apagar qualquer registro público", "Exigir a senha do sistema", "Impedir qualquer tratamento, sempre"], correct_index: 0 },
  ],
  3: [ // LAI
    { question: "Na Lei de Acesso à Informação, a regra geral é:", options: ["Sigilo como regra, acesso como exceção", "Publicidade como regra, sigilo como exceção", "Acesso apenas para servidores", "Acesso apenas com ordem judicial"], correct_index: 1 },
    { question: "Transparência ativa é quando o órgão:", options: ["Espera o cidadão pedir", "Divulga informações de interesse público por iniciativa própria, sem pedido", "Responde apenas por telefone", "Publica somente no Diário Oficial"], correct_index: 1 },
    { question: "O prazo inicial para responder a um pedido de acesso à informação é de:", options: ["5 dias", "20 dias, prorrogáveis por mais 10 com justificativa", "60 dias", "Não há prazo"], correct_index: 1 },
    { question: "Para fazer um pedido pela LAI, o cidadão precisa:", options: ["Justificar o motivo do pedido", "Apenas se identificar e especificar a informação desejada", "Ser servidor público", "Pagar uma taxa sempre"], correct_index: 1 },
    { question: "Informação pessoal relativa à intimidade e à vida privada:", options: ["Deve ser sempre divulgada", "Tem acesso restrito, protegida pela LAI e pela LGPD", "Pode ser vendida", "É publicada no portal da transparência"], correct_index: 1 },
    { question: "Se o pedido for negado, o cidadão pode:", options: ["Nada fazer", "Recorrer à autoridade superior e às instâncias previstas na LAI", "Processar o atendente pessoalmente", "Pedir novamente com outro nome"], correct_index: 1 },
    { question: "O Serviço de Informação ao Cidadão (SIC) serve para:", options: ["Vender serviços do órgão", "Receber e orientar pedidos de acesso à informação", "Substituir a ouvidoria em tudo", "Arquivar documentos sigilosos"], correct_index: 1 },
    { question: "Dados abertos são dados públicos:", options: ["Em papel, na recepção", "Disponíveis em formato aberto, reutilizável e legível por máquina", "Protegidos por senha", "Apenas para pesquisadores"], correct_index: 1 },
  ],
  4: [ // Novas Tecnologias
    { question: "Assinatura eletrônica via gov.br permite:", options: ["Assinar documentos digitais com validade jurídica", "Substituir o CPF", "Acessar qualquer sistema sem senha", "Emitir dinheiro digital"], correct_index: 0 },
    { question: "Ao usar inteligência artificial generativa no trabalho, o servidor deve:", options: ["Colar dados sigilosos de cidadãos para agilizar", "Conferir as respostas e nunca inserir dados pessoais ou sigilosos", "Confiar sem revisar, pois a IA não erra", "Usar apenas em casa"], correct_index: 1 },
    { question: "Computação em nuvem, no serviço público, significa:", options: ["Guardar arquivos apenas no pendrive", "Usar servidores e serviços pela internet, com regras de segurança e contratação", "Trabalhar sem internet", "Não precisar de backup"], correct_index: 1 },
    { question: "Um documento digital assinado eletronicamente:", options: ["Não tem valor nenhum", "Tem validade jurídica quando a assinatura atende aos requisitos legais", "Vale apenas impresso", "Precisa de reconhecimento em cartório sempre"], correct_index: 1 },
    { question: "Automatizar uma tarefa repetitiva com planilha ou sistema serve para:", options: ["Eliminar a conferência humana", "Ganhar tempo e reduzir erros, mantendo a conferência do resultado", "Esconder informações", "Substituir o planejamento"], correct_index: 1 },
    { question: "A conta gov.br com nível prata ou ouro permite:", options: ["Acessar mais serviços digitais com maior segurança de identidade", "Não usar senha nunca", "Votar pela internet", "Emitir passaporte automaticamente"], correct_index: 0 },
    { question: "Antes de adotar uma ferramenta nova no setor, é importante verificar:", options: ["Apenas se é gratuita", "Segurança, proteção de dados, custo e se resolve o problema real", "Se os colegas gostam da cor", "Nada: tecnologia nova é sempre melhor"], correct_index: 1 },
    { question: "Reunião por videoconferência com gravação deve:", options: ["Gravar sem avisar", "Avisar os participantes e guardar a gravação conforme as regras do órgão", "Ser publicada nas redes sociais", "Substituir toda ata sempre"], correct_index: 1 },
  ],
  5: [ // Papel, Qualidade e Consolidação
    { question: "Qualidade da informação significa que o dado registrado está:", options: ["Apenas digitado", "Correto, completo, atualizado e confiável para decidir", "Guardado em papel", "Disponível para todos"], correct_index: 1 },
    { question: "Preencher um sistema com dados aproximados 'para depois corrigir' gera:", options: ["Nenhum problema", "Decisões erradas, retrabalho e perda de confiança nos relatórios", "Mais rapidez sem custo", "Melhor avaliação do setor"], correct_index: 1 },
    { question: "Consolidar informações de várias fontes exige, antes de somar:", options: ["Somar tudo direto", "Conferir período, unidade, duplicidades e o que cada número representa", "Usar só a maior fonte", "Apagar as fontes menores"], correct_index: 1 },
    { question: "O papel do servidor que alimenta o sistema é:", options: ["Apenas digitar o que mandam", "Registrar com precisão, pois outros decidem e prestam contas com aquele dado", "Guardar a informação só para si", "Preencher no fim do mês de memória"], correct_index: 1 },
    { question: "Dois relatórios do mesmo período com números diferentes indicam:", options: ["Que um deles deve ser escondido", "Necessidade de reconciliar fontes, critérios e datas antes de divulgar", "Que números não importam", "Erro sempre do cidadão"], correct_index: 1 },
    { question: "Padronizar o preenchimento (mesmos campos, mesmos critérios) serve para:", options: ["Burocratizar", "Permitir comparar períodos e setores com confiança", "Aumentar o trabalho sem ganho", "Impedir a transparência"], correct_index: 1 },
    { question: "Ao perceber um erro em dado já enviado, a atitude correta é:", options: ["Deixar como está", "Corrigir pela via oficial e avisar quem usa o dado", "Alterar sem registrar", "Culpar o sistema"], correct_index: 1 },
    { question: "Indicadores bem construídos ajudam a gestão porque:", options: ["Enfeitam o relatório", "Mostram, com número confiável, onde agir e se a ação funcionou", "Substituem o planejamento", "São exigência apenas do tribunal de contas"], correct_index: 1 },
  ],
};

// Exercícios de fixação em tela (resposta imediata e explicada), por módulo.
export const FIXACAO = {
  1: [
    { question: "Chegou um e-mail 'do banco do órgão' pedindo para confirmar a senha pelo link. O que fazer?", options: ["Clicar e confirmar", "Não clicar, não informar senha e avisar o TI", "Responder pedindo mais informações"], correct_index: 1, explain: "Nenhum órgão ou banco pede senha por e-mail. Isso é phishing: não clique e avise o setor de TI." },
    { question: "Qual senha é mais segura?", options: ["Data de nascimento", "Frase longa e única, com 2FA ativado", "A mesma senha forte em todos os sistemas"], correct_index: 1, explain: "Frase-senha longa e única por sistema, somada à autenticação em dois fatores, é a combinação mais segura." },
    { question: "Você vai almoçar e volta em 40 minutos. E a tela do computador?", options: ["Deixo aberta, é rapidinho", "Bloqueio a tela antes de sair", "Peço ao colega para vigiar"], correct_index: 1, explain: "Tela desbloqueada é porta aberta: qualquer pessoa pode agir no seu nome. Bloqueie sempre ao sair." },
  ],
  2: [
    { question: "Para cadastrar um atendimento, pediram nome, CPF, religião e renda, mas o serviço só precisa de nome e CPF. O que vale?", options: ["Coletar tudo, pode ser útil depois", "Coletar só o necessário para aquele serviço", "Coletar tudo e guardar em papel"], correct_index: 1, explain: "Princípio da necessidade: só se coleta o dado necessário para a finalidade. Religião é ainda dado sensível." },
    { question: "Um colega pede a lista de pacientes atendidos para 'fazer um estudo próprio'. Você:", options: ["Envia, é colega de trabalho", "Não envia: uso sem finalidade oficial e sem base legal", "Envia sem os nomes, de qualquer jeito"], correct_index: 1, explain: "Dado de saúde é sensível. Compartilhar sem finalidade pública e base legal viola a LGPD." },
    { question: "Percebeu que enviou uma planilha com dados pessoais para o destinatário errado. Primeiro passo?", options: ["Torcer para ninguém abrir", "Avisar imediatamente a chefia/encarregado de dados", "Apagar o e-mail enviado e silenciar"], correct_index: 1, explain: "Incidente se comunica na hora: só assim o órgão avalia o risco e, se preciso, avisa ANPD e titulares." },
  ],
  3: [
    { question: "Um cidadão pede, pela LAI, o contrato de uma empresa com o município, sem dizer o motivo. Ele precisa justificar?", options: ["Sim, sem motivo não há acesso", "Não: basta se identificar e especificar a informação", "Sim, e pagar taxa"], correct_index: 1, explain: "A LAI veda exigir motivação. Publicidade é a regra; sigilo, a exceção fundamentada." },
    { question: "Publicar no site os gastos do órgão, sem ninguém pedir, é exemplo de:", options: ["Transparência passiva", "Transparência ativa", "Vazamento de dados"], correct_index: 1, explain: "Transparência ativa é divulgar por iniciativa própria informações de interesse público." },
    { question: "O prazo inicial de resposta a um pedido LAI é de:", options: ["20 dias, prorrogáveis por 10 com justificativa", "90 dias", "Sem prazo definido"], correct_index: 0, explain: "São 20 dias, com prorrogação de 10 mediante justificativa expressa ao solicitante." },
  ],
  4: [
    { question: "Você quer resumir um relatório com IA generativa. O que NÃO deve colar na ferramenta?", options: ["O título do relatório", "Dados pessoais ou sigilosos de cidadãos", "Perguntas sobre o tema"], correct_index: 1, explain: "Dado pessoal/sigiloso não entra em IA pública. E toda resposta da IA precisa de conferência humana." },
    { question: "Assinar um ofício digitalmente pelo gov.br:", options: ["Não tem validade", "Tem validade jurídica, conforme o nível da assinatura", "Vale só se imprimir depois"], correct_index: 1, explain: "A assinatura eletrônica gov.br tem validade jurídica prevista em lei, conforme o nível (prata/ouro)." },
    { question: "Automatizou uma planilha que soma os atendimentos do mês. Antes de enviar o total, você:", options: ["Envia direto, a máquina não erra", "Confere amostras e o critério da soma", "Apaga a planilha original"], correct_index: 1, explain: "Automação reduz erro, mas não elimina a conferência: critério errado automatiza o erro." },
  ],
  5: [
    { question: "Dois sistemas mostram totais diferentes de atendimentos no mesmo mês. Antes de divulgar, você:", options: ["Divulga o maior", "Reconcilia período, critério e duplicidades das fontes", "Divulga a média dos dois"], correct_index: 1, explain: "Consolidar é reconciliar antes de somar: mesmo período, mesmo critério, sem duplicidade." },
    { question: "Preencher o sistema 'de memória' no fim do mês costuma gerar:", options: ["Dados mais completos", "Erro, esquecimento e relatório não confiável", "Economia de tempo sem custo"], correct_index: 1, explain: "Registro feito na hora, com o documento na mão, é o que garante qualidade da informação." },
    { question: "Achou um erro num dado já enviado à gestão. O caminho certo é:", options: ["Corrigir calado no sistema", "Corrigir pela via oficial e avisar quem usa o dado", "Esperar alguém perceber"], correct_index: 1, explain: "Correção transparente preserva a confiança: quem decidiu com o dado errado precisa saber." },
  ],
};
