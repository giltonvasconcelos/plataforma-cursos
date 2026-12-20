-- Seed: Trilha Autonomia Digital 60+ (rascunho) — 6 cursos (unidades) × 6 capítulos
-- Owner: administrador (vasconcelos.gilton@gmail.com). Nada publicado: cursos e trilha em rascunho.

do $seed$
declare
  v_owner uuid;
  v_track bigint;
  v_course bigint;
  v_module bigint;
  u record;
  ch record;
begin
  select id into v_owner from auth.users where email = 'vasconcelos.gilton@gmail.com';
  if v_owner is null then raise exception 'admin nao encontrado'; end if;

  insert into public.tracks (owner_id, slug, title, subtitle, description, status, price_cents)
  values (v_owner, 'autonomia-digital-60', 'Autonomia Digital 60+',
    'Celular sem medo, no seu ritmo: trilha guiada para pessoas 60+',
    'Trilha de letramento digital para pessoas 60+: 6 unidades, do primeiro toque no celular à autonomia completa — conversar com a família, não cair em golpes, usar serviços públicos e bancários e aproveitar o celular para aprender e se divertir. Capítulos curtos e guiados, letra grande, uma ideia por vez, sem nota punitiva: errou, lê a explicação e segue.',
    'rascunho', 0)
  on conflict (slug) do update set title = excluded.title, subtitle = excluded.subtitle, description = excluded.description
  returning id into v_track;

  for u in
    select * from (values
      (1, 'autonomia-60-u1-primeiros-passos', 'Unidade 1 — Primeiros passos: conhecendo meu celular', 'Perder o medo do aparelho e dominar o básico.'),
      (2, 'autonomia-60-u2-conversar', 'Unidade 2 — Conversar com quem importa', 'Comunicação com família e amigos, com autonomia.'),
      (3, 'autonomia-60-u3-seguranca', 'Unidade 3 — Segurança: não cair em golpe', 'Reconhecer e bloquear as fraudes mais comuns.'),
      (4, 'autonomia-60-u4-servicos', 'Unidade 4 — Serviços do dia a dia', 'Resolver a vida pelo celular, sem fila e sem depender de ninguém.'),
      (5, 'autonomia-60-u5-informacao-lazer', 'Unidade 5 — Informação, lazer e memória', 'Aproveitar o celular para aprender e se divertir, sem ser enganado.'),
      (6, 'autonomia-60-u6-autonomia', 'Unidade 6 — Autonomia: eu consigo', 'Consolidar tudo e saber pedir ajuda com segurança.')
    ) as t(pos, slug, title, subtitle)
  loop
    insert into public.courses (owner_id, slug, title, subtitle, description, category, price_cents, status)
    values (v_owner, u.slug, u.title, u.subtitle,
      u.subtitle || ' Parte da trilha Autonomia Digital 60+: capítulos curtos e guiados, com práticas simuladas e pergunta de fixação comentada.',
      'Autonomia Digital 60+', 0, 'rascunho')
    on conflict (slug) do update set title = excluded.title, subtitle = excluded.subtitle
    returning id into v_course;

    insert into public.track_courses (track_id, course_id, position, required)
    values (v_track, v_course, u.pos, true)
    on conflict (track_id, course_id) do update set position = excluded.position;

    delete from public.modules where course_id = v_course;
    insert into public.modules (course_id, title, position) values (v_course, u.title, 1) returning id into v_module;

    for ch in
      select * from (values
        (1,1,'Ligar, desligar e carregar sem mistério (bateria e cabo)'),
        (1,2,'A tela inicial: ícones, botões e o que cada um faz'),
        (1,3,'Letra maior, som mais alto: deixar o celular do meu jeito'),
        (1,4,'Internet no celular: Wi-Fi de casa e dados móveis'),
        (1,5,'Câmera e fotos: guardar e rever os momentos'),
        (1,6,'A regra de ouro: parou, respirou, confirmou'),
        (2,1,'Contatos: guardar nomes e números sem perder ninguém'),
        (2,2,'Ligações e mensagens de texto'),
        (2,3,'WhatsApp I: mensagens e áudios (ouvir e responder)'),
        (2,4,'WhatsApp II: fotos, vídeos e figurinhas com cuidado'),
        (2,5,'Videochamada: ver a família de longe'),
        (2,6,'Grupos de WhatsApp: participar sem cair em confusão'),
        (3,1,'Os golpes mais comuns (falso banco, falso parente, prêmio falso)'),
        (3,2,'Senhas e bloqueios: a chave da sua casa digital'),
        (3,3,'Pix sem medo: conferir antes de enviar'),
        (3,4,'Links e mensagens suspeitas: como desconfiar'),
        (3,5,'O combinado de família: palavra-chave e confirmação por outro canal'),
        (3,6,'Se algo der errado: quem procurar e o que fazer primeiro'),
        (4,1,'gov.br: sua identidade digital'),
        (4,2,'Meu SUS Digital: cartão, vacinas e exames'),
        (4,3,'Meu INSS: benefício, extrato e prova de vida'),
        (4,4,'Banco no celular: saldo, extrato e boletos'),
        (4,5,'Pagamentos: Pix, código de barras e comprovantes'),
        (4,6,'Transporte e mapas: chegar onde precisa'),
        (5,1,'Notícias: como saber se é verdade'),
        (5,2,'YouTube e vídeos: assistir, pausar e encontrar o que gosta'),
        (5,3,'Música e rádio no celular'),
        (5,4,'Fotos e memórias: organizar e compartilhar com a família'),
        (5,5,'Redes sociais com cuidado: o que mostrar e o que guardar'),
        (5,6,'Leitura e aprendizado: livros, cursos e a Bíblia no celular'),
        (6,1,'Revisão da trilha: o que aprendi (quiz final comentado)'),
        (6,2,'Quando o celular "trava": soluções simples antes de pedir ajuda'),
        (6,3,'Pedir ajuda sem risco: quem pode ajudar e o que nunca entregar'),
        (6,4,'Direitos digitais: privacidade, dados pessoais e respeito'),
        (6,5,'Meu plano pessoal: o que vou usar toda semana'),
        (6,6,'Conclusão da trilha: certificado e próximos passos')
      ) as t(unit_pos, pos, title)
      where t.unit_pos = u.pos
    loop
      insert into public.lessons (module_id, title, kind, position, is_preview, body)
      values (v_module, ch.title, 'texto', ch.pos, ch.pos = 1,
        'Capítulo guiado da trilha Autonomia Digital 60+ (conteúdo em produção). Formato: cena do dia a dia → ideia central → práticas simuladas → pergunta de fixação com explicação de cada alternativa → frase-síntese. Letra grande ajustável (A−/A+) e áudio por tela no modo guiado.');
    end loop;
  end loop;
end $seed$;

-- Apostila PDF do Módulo 1 (protótipo) na Unidade 3
insert into public.lessons (module_id, title, kind, position, is_preview, external_url, body)
select m.id, 'Apostila — Módulo 1: Os golpes mais comuns (PDF)', 'apostila', 90, false,
  'https://drive.google.com/file/d/1oMWjUYo1NbTi4TytfxBhCTw8TC_m8G-f/view?usp=drivesdk',
  'PDF de celular do Módulo 1 (protótipo): os golpes mais comuns, em letra grande, para ler, imprimir ou compartilhar no WhatsApp.'
from public.modules m
join public.courses c on c.id = m.course_id
where c.slug = 'autonomia-60-u3-seguranca'
  and not exists (select 1 from public.lessons l where l.module_id = m.id and l.kind = 'apostila');
