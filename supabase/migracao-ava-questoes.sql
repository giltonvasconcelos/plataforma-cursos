-- AVA: completa cada questionário de módulo para 18 questões (15-20, nota mínima 6,0).
-- Rodar guiado no SQL Editor. Depois de rodar, esvaziar EXTRA_QUESTIONS em
-- assets/quiz-extra.js para não duplicar (o front soma banco + arquivo).
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'Ao receber um e-mail urgente pedindo sua senha do sistema, a atitude correta é:', '["Responder rapidamente para não bloquear o acesso","Não clicar, não informar a senha e avisar o setor de TI","Encaminhar para os colegas confirmarem","Clicar no link, mas não digitar nada"]'::jsonb, 1, 11
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='Ao receber um e-mail urgente pedindo sua senha do sistema, a atitude correta é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'A autenticação em dois fatores (2FA) protege porque:', '["Deixa a senha mais curta","Exige algo que você sabe e algo que você tem","Dispensa o uso de senha","Funciona apenas em computadores novos"]'::jsonb, 1, 12
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='A autenticação em dois fatores (2FA) protege porque:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'Um pendrive encontrado no estacionamento do órgão deve ser:', '["Conectado para identificar o dono","Entregue ao setor de TI sem ser conectado","Formatado e reutilizado","Guardado na gaveta"]'::jsonb, 1, 13
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='Um pendrive encontrado no estacionamento do órgão deve ser:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'Manter o sistema e os programas atualizados serve principalmente para:', '["Deixar o computador mais bonito","Corrigir falhas de segurança conhecidas","Aumentar o espaço em disco","Trocar a senha automaticamente"]'::jsonb, 1, 14
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='Manter o sistema e os programas atualizados serve principalmente para:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'Ao sair da sua mesa, mesmo por poucos minutos, você deve:', '["Deixar a tela aberta para agilizar a volta","Bloquear a tela do computador","Pedir a um colega para olhar","Fechar apenas o navegador"]'::jsonb, 1, 15
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='Ao sair da sua mesa, mesmo por poucos minutos, você deve:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'Compartilhar sua senha com um colega de confiança é:', '["Aceitável em dias de muito trabalho","Permitido se ele for do mesmo setor","Nunca aceitável: a senha é pessoal e intransferível","Obrigatório quando você sai de férias"]'::jsonb, 2, 16
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='Compartilhar sua senha com um colega de confiança é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'O backup (cópia de segurança) dos arquivos de trabalho serve para:', '["Substituir o antivírus","Recuperar os dados em caso de falha, erro ou ataque","Acelerar a internet","Dispensar o salvamento no sistema oficial"]'::jsonb, 1, 17
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='O backup (cópia de segurança) dos arquivos de trabalho serve para:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 8, 'Um link encurtado recebido por mensagem, sem contexto, deve ser tratado como:', '["Seguro, pois é curto","Suspeito até confirmar a origem por outro canal","Obrigatório de abrir","Seguro se vier de número conhecido"]'::jsonb, 1, 18
where not exists (select 1 from public.quiz_questions where lesson_id=8 and question='Um link encurtado recebido por mensagem, sem contexto, deve ser tratado como:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'Na LGPD, dado pessoal é:', '["Apenas o CPF","Informação relacionada a pessoa natural identificada ou identificável","Somente dados de saúde","Qualquer dado do órgão público"]'::jsonb, 1, 11
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='Na LGPD, dado pessoal é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'Dado pessoal sensível inclui, por exemplo:', '["Nome e cargo do servidor","Dados de saúde e convicção religiosa","Endereço do órgão","Telefone institucional"]'::jsonb, 1, 12
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='Dado pessoal sensível inclui, por exemplo:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'O princípio da finalidade na LGPD significa que os dados devem ser:', '["Guardados para sempre","Usados apenas para o propósito informado na coleta","Compartilhados com todos os setores","Coletados o máximo possível"]'::jsonb, 1, 13
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='O princípio da finalidade na LGPD significa que os dados devem ser:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'Ao atender um cidadão, pedir dados além do necessário para o serviço:', '["É boa prática de prevenção","Fere o princípio da necessidade (minimização)","É exigido pela LGPD","Não tem relação com a LGPD"]'::jsonb, 1, 14
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='Ao atender um cidadão, pedir dados além do necessário para o serviço:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'O encarregado pelo tratamento de dados pessoais (DPO) é:', '["O servidor mais antigo do setor","O canal de comunicação entre controlador, titulares e a ANPD","Quem digita os dados no sistema","Um cargo apenas de empresas privadas"]'::jsonb, 1, 15
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='O encarregado pelo tratamento de dados pessoais (DPO) é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'Um vazamento de dados pessoais no órgão deve ser:', '["Escondido para não gerar pânico","Comunicado internamente de imediato, para avaliação e eventual aviso à ANPD e aos titulares","Resolvido apenas trocando a senha","Ignorado se forem poucos dados"]'::jsonb, 1, 16
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='Um vazamento de dados pessoais no órgão deve ser:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'Enviar uma planilha com dados de pacientes para o e-mail pessoal para trabalhar em casa é:', '["Permitido, pois é para trabalhar","Tratamento sem base e sem segurança: não deve ser feito","Obrigatório em home office","Permitido se apagar depois"]'::jsonb, 1, 17
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='Enviar uma planilha com dados de pacientes para o e-mail pessoal para trabalhar em casa é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 19, 'O titular dos dados tem direito de:', '["Acessar e corrigir seus dados pessoais tratados pelo órgão","Apagar qualquer registro público","Exigir a senha do sistema","Impedir qualquer tratamento, sempre"]'::jsonb, 0, 18
where not exists (select 1 from public.quiz_questions where lesson_id=19 and question='O titular dos dados tem direito de:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'Na Lei de Acesso à Informação, a regra geral é:', '["Sigilo como regra, acesso como exceção","Publicidade como regra, sigilo como exceção","Acesso apenas para servidores","Acesso apenas com ordem judicial"]'::jsonb, 1, 11
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='Na Lei de Acesso à Informação, a regra geral é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'Transparência ativa é quando o órgão:', '["Espera o cidadão pedir","Divulga informações de interesse público por iniciativa própria, sem pedido","Responde apenas por telefone","Publica somente no Diário Oficial"]'::jsonb, 1, 12
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='Transparência ativa é quando o órgão:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'O prazo inicial para responder a um pedido de acesso à informação é de:', '["5 dias","20 dias, prorrogáveis por mais 10 com justificativa","60 dias","Não há prazo"]'::jsonb, 1, 13
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='O prazo inicial para responder a um pedido de acesso à informação é de:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'Para fazer um pedido pela LAI, o cidadão precisa:', '["Justificar o motivo do pedido","Apenas se identificar e especificar a informação desejada","Ser servidor público","Pagar uma taxa sempre"]'::jsonb, 1, 14
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='Para fazer um pedido pela LAI, o cidadão precisa:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'Informação pessoal relativa à intimidade e à vida privada:', '["Deve ser sempre divulgada","Tem acesso restrito, protegida pela LAI e pela LGPD","Pode ser vendida","É publicada no portal da transparência"]'::jsonb, 1, 15
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='Informação pessoal relativa à intimidade e à vida privada:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'Se o pedido for negado, o cidadão pode:', '["Nada fazer","Recorrer à autoridade superior e às instâncias previstas na LAI","Processar o atendente pessoalmente","Pedir novamente com outro nome"]'::jsonb, 1, 16
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='Se o pedido for negado, o cidadão pode:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'O Serviço de Informação ao Cidadão (SIC) serve para:', '["Vender serviços do órgão","Receber e orientar pedidos de acesso à informação","Substituir a ouvidoria em tudo","Arquivar documentos sigilosos"]'::jsonb, 1, 17
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='O Serviço de Informação ao Cidadão (SIC) serve para:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 29, 'Dados abertos são dados públicos:', '["Em papel, na recepção","Disponíveis em formato aberto, reutilizável e legível por máquina","Protegidos por senha","Apenas para pesquisadores"]'::jsonb, 1, 18
where not exists (select 1 from public.quiz_questions where lesson_id=29 and question='Dados abertos são dados públicos:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Assinatura eletrônica via gov.br permite:', '["Assinar documentos digitais com validade jurídica","Substituir o CPF","Acessar qualquer sistema sem senha","Emitir dinheiro digital"]'::jsonb, 0, 11
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Assinatura eletrônica via gov.br permite:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Ao usar inteligência artificial generativa no trabalho, o servidor deve:', '["Colar dados sigilosos de cidadãos para agilizar","Conferir as respostas e nunca inserir dados pessoais ou sigilosos","Confiar sem revisar, pois a IA não erra","Usar apenas em casa"]'::jsonb, 1, 12
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Ao usar inteligência artificial generativa no trabalho, o servidor deve:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Computação em nuvem, no serviço público, significa:', '["Guardar arquivos apenas no pendrive","Usar servidores e serviços pela internet, com regras de segurança e contratação","Trabalhar sem internet","Não precisar de backup"]'::jsonb, 1, 13
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Computação em nuvem, no serviço público, significa:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Um documento digital assinado eletronicamente:', '["Não tem valor nenhum","Tem validade jurídica quando a assinatura atende aos requisitos legais","Vale apenas impresso","Precisa de reconhecimento em cartório sempre"]'::jsonb, 1, 14
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Um documento digital assinado eletronicamente:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Automatizar uma tarefa repetitiva com planilha ou sistema serve para:', '["Eliminar a conferência humana","Ganhar tempo e reduzir erros, mantendo a conferência do resultado","Esconder informações","Substituir o planejamento"]'::jsonb, 1, 15
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Automatizar uma tarefa repetitiva com planilha ou sistema serve para:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'A conta gov.br com nível prata ou ouro permite:', '["Acessar mais serviços digitais com maior segurança de identidade","Não usar senha nunca","Votar pela internet","Emitir passaporte automaticamente"]'::jsonb, 0, 16
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='A conta gov.br com nível prata ou ouro permite:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Antes de adotar uma ferramenta nova no setor, é importante verificar:', '["Apenas se é gratuita","Segurança, proteção de dados, custo e se resolve o problema real","Se os colegas gostam da cor","Nada: tecnologia nova é sempre melhor"]'::jsonb, 1, 17
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Antes de adotar uma ferramenta nova no setor, é importante verificar:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 39, 'Reunião por videoconferência com gravação deve:', '["Gravar sem avisar","Avisar os participantes e guardar a gravação conforme as regras do órgão","Ser publicada nas redes sociais","Substituir toda ata sempre"]'::jsonb, 1, 18
where not exists (select 1 from public.quiz_questions where lesson_id=39 and question='Reunião por videoconferência com gravação deve:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Qualidade da informação significa que o dado registrado está:', '["Apenas digitado","Correto, completo, atualizado e confiável para decidir","Guardado em papel","Disponível para todos"]'::jsonb, 1, 11
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Qualidade da informação significa que o dado registrado está:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Preencher um sistema com dados aproximados ''para depois corrigir'' gera:', '["Nenhum problema","Decisões erradas, retrabalho e perda de confiança nos relatórios","Mais rapidez sem custo","Melhor avaliação do setor"]'::jsonb, 1, 12
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Preencher um sistema com dados aproximados ''para depois corrigir'' gera:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Consolidar informações de várias fontes exige, antes de somar:', '["Somar tudo direto","Conferir período, unidade, duplicidades e o que cada número representa","Usar só a maior fonte","Apagar as fontes menores"]'::jsonb, 1, 13
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Consolidar informações de várias fontes exige, antes de somar:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'O papel do servidor que alimenta o sistema é:', '["Apenas digitar o que mandam","Registrar com precisão, pois outros decidem e prestam contas com aquele dado","Guardar a informação só para si","Preencher no fim do mês de memória"]'::jsonb, 1, 14
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='O papel do servidor que alimenta o sistema é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Dois relatórios do mesmo período com números diferentes indicam:', '["Que um deles deve ser escondido","Necessidade de reconciliar fontes, critérios e datas antes de divulgar","Que números não importam","Erro sempre do cidadão"]'::jsonb, 1, 15
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Dois relatórios do mesmo período com números diferentes indicam:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Padronizar o preenchimento (mesmos campos, mesmos critérios) serve para:', '["Burocratizar","Permitir comparar períodos e setores com confiança","Aumentar o trabalho sem ganho","Impedir a transparência"]'::jsonb, 1, 16
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Padronizar o preenchimento (mesmos campos, mesmos critérios) serve para:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Ao perceber um erro em dado já enviado, a atitude correta é:', '["Deixar como está","Corrigir pela via oficial e avisar quem usa o dado","Alterar sem registrar","Culpar o sistema"]'::jsonb, 1, 17
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Ao perceber um erro em dado já enviado, a atitude correta é:');
insert into public.quiz_questions (lesson_id, question, options, correct_index, position)
select 49, 'Indicadores bem construídos ajudam a gestão porque:', '["Enfeitam o relatório","Mostram, com número confiável, onde agir e se a ação funcionou","Substituem o planejamento","São exigência apenas do tribunal de contas"]'::jsonb, 1, 18
where not exists (select 1 from public.quiz_questions where lesson_id=49 and question='Indicadores bem construídos ajudam a gestão porque:');
-- Atualiza o texto das aulas de questionário para a regra nova
update public.lessons set body='Responda às 18 questões. Nota mínima para aprovação: 6,0. Você pode refazer após revisar o conteúdo; todas as tentativas ficam registradas.'
where kind='questionario';
