// Questões de módulo migradas para o banco em 24/12/2026 (sessão guiada de SQLs):
// EXTRA_QUESTIONS fica vazio para não duplicar com quiz_questions.
// FIXACAO restaurada em 26/12/2026 do commit 2396043 (antes do esvaziamento
// 9a27101): fixação rápida no fim de cada aula, 3 perguntas por módulo,
// rodando pela posição da aula.
export const EXTRA_QUESTIONS = {};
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
