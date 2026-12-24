"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type {
  ActivityRecord as Entry,
  StudentDashboardData as Student,
  PersonalDashboardEntry,
  FinalScoreEntry as Score,
} from "@/lib/supabase/types";

type Member = Omit<PersonalDashboardEntry, "student_id" | "finished_at">;
const activities = [
  { key: "workout", title: "Treino realizado", points: 10 },
  { key: "cardio", title: "Cardio realizado", points: 5 },
  { key: "water", title: "Meta de água batida", points: 2 },
] as const;
const number = (n: number) => String(n).padStart(2, "0");
const active = (m: Member) => m.status === "active";
const label = (e: Entry) =>
  activities.find((a) => a.key === e.activity_type)?.title ??
  "Ajuste do personal";
function stamp(e: Entry) {
  const d = new Date(e.created_at);
  return (
    number(d.getDate()) +
    " " +
    d.toLocaleString("pt-BR", { month: "short" }).replace(".", "") +
    " · " +
    number(d.getHours()) +
    ":" +
    number(d.getMinutes())
  );
}
async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const data = await res.json();
  if (!res.ok || data?.success === false) {
    if (res.status === 401 && path !== "auth/login")
      location.replace("/desafio");
    if (path === "auth/login") {
      const detail = String(data?.error ?? data?.message ?? "");
      if (/fetch failed|failed to fetch|network error/i.test(detail) || res.status >= 500) {
        throw new Error(
          "Serviço de login indisponível. Tente novamente em alguns minutos.",
        );
      }
      if (/e-mail não confirmado/i.test(detail)) {
        throw new Error("Confirme seu e-mail antes de entrar.");
      }
      if (/credenciais inválidas|invalid login credentials/i.test(detail)) {
        throw new Error("E-mail ou usuário e senha não conferem.");
      }
    }
    throw new Error(data?.message || data?.error || "Tente novamente.");
  }
  return data;
}
function message(e: unknown) {
  return e instanceof Error &&
    !(e instanceof TypeError || e instanceof SyntaxError)
    ? e.message
    : "Confira sua conexão e tente novamente.";
}
function Heading({
  tag,
  title,
  children,
}: {
  tag: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="intro">
      <div className="tag">{tag}</div>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
function ErrorBox({ error }: { error: string }) {
  return error ? (
    <div role="alert" className="notice bad">
      {error}
      {error.startsWith("E-mail ou") && (
        <p>Confira seus dados e tente novamente.</p>
      )}
    </div>
  ) : null;
}
function Login() {
  const [personal, choose] = useState(false),
    [visible, show] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim(),
      password = f.get("password");
    if (!email || !password)
      return fail("E-mail ou usuário e senha não conferem.");
    if (!email.includes("@"))
      return fail("Use o e-mail cadastrado para entrar.");
    wait(true);
    fail("");
    try {
      const { user } = await api<{ user: { role: string } }>("auth/login", {
        email,
        password,
      });
      location.assign(
        user.role === "personal" ? "/desafio/personal" : "/desafio/aluna",
      );
    } catch (err) {
      fail(message(err));
      wait(false);
    }
  }
  return (
    <div className="access">
      <div
        className="poster"
        role="img"
        aria-label="Desafio Glúteo de Aço 2.0 — Thalison Dantas"
      />
      <main>
        <Heading
          tag={personal ? "02  /  ÁREA ADMINISTRATIVA" : "02  /  ÁREA DA ALUNA"}
          title={personal ? "Acesso do personal" : "Acesso da aluna"}
        >
          {personal
            ? "Entre para acompanhar participantes e auditar a pontuação."
            : "Entre para registrar suas atividades e acompanhar sua evolução."}
        </Heading>
        <form onSubmit={login}>
          <div className="tabs">
            {["Aluna", "Personal"].map((v, i) => (
              <button
                key={v}
                type="button"
                disabled={busy}
                aria-pressed={personal === !!i}
                onClick={() => {
                  choose(!!i);
                  fail("");
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <label>
            E-mail ou usuário
            <input
              name="email"
              autoComplete="username"
              placeholder="Digite seu e-mail ou usuário"
            />
          </label>
          <div className="password">
            <label>
              Senha
              <input
                name="password"
                autoComplete="current-password"
                type={visible ? "text" : "password"}
                placeholder="Digite sua senha"
              />
            </label>
            <button type="button" onClick={() => show(!visible)}>
              {visible ? "Ocultar" : "Mostrar"}
            </button>
          </div>
          <ErrorBox error={error} />
          <Link className="forgot" href="/desafio/suporte#ajuda">
            Esqueci minha senha
          </Link>
          <button className="cta" disabled={busy}>
            {busy
              ? "Entrando…"
              : personal
                ? "Entrar no painel do personal →"
                : "Entrar no desafio →"}
          </button>
        </form>
        <footer>
          Problemas para entrar? {" "}
          <Link href="/desafio/suporte">Acesse o suporte ↗</Link>
        </footer>
      </main>
    </div>
  );
}
function Support() {
  const faq = [
    [
      "Não consigo entrar.",
      "Confira seu e-mail ou usuário e sua senha. Se precisar, use “Esqueci minha senha” na tela de acesso.",
    ],
    [
      "Como ganho pontos?",
      "Treino realizado vale 10 pontos, cardio vale 5 e bater a meta de água vale 2.",
    ],
    [
      "Por que meu saldo mudou?",
      "Confira a justificativa no extrato. Somente o personal pode adicionar ou reduzir pontos manualmente.",
    ],
    [
      "Posso registrar após finalizar?",
      "Não. Ao finalizar, você mantém acesso ao saldo e ao extrato, mas não pode registrar mais atividades.",
    ],
  ];
  return (
    <main className="help">
      <Link className="back" href="/desafio">
        ‹  Voltar ao acesso
      </Link>
      <Heading tag="05  /  SUPORTE" title="COMO PODEMOS AJUDAR?">
        Encontre respostas sobre acesso, atividades e pontuação no Glúteo de
        Aço.
      </Heading>
      <h2>Dúvidas frequentes</h2>
      {faq.map(([q, a]) => (
        <article className="box" key={q}>
          <strong>{q}</strong>
          <p>{a}</p>
        </article>
      ))}
      <section className="box" id="ajuda">
        <div className="tag">AINDA PRECISA DE AJUDA?</div>
        <h2>Fale com Thalison Dantas</h2>
        <p>
          Para dúvidas sobre sua conta ou sobre um lançamento, procure o
          personal pelo mesmo canal em que você recebeu o convite.
        </p>
      </section>
    </main>
  );
}
function History({ rows }: { rows: Entry[] }) {
  return (
    <div className="box history" tabIndex={rows.length > 4 ? 0 : undefined}>
      {!rows.length && <p>Nenhum lançamento até agora.</p>}
      {rows.map((e) => (
        <div key={e.id} className="line">
          <div>
            {label(e)}
            <small>{stamp(e)}</small>
            {e.activity_type.startsWith("manual") && (
              <small>{e.description}</small>
            )}
          </div>
          <b className={e.points < 0 ? "red" : "cyan"}>
            {e.points > 0 ? "+" : ""}
            {e.points} pts
          </b>
        </div>
      ))}
    </div>
  );
}
type Board = {
  members: Member[];
  student?: Student;
  entries: Entry[];
  scores?: Score[];
};
async function readBoard(page: string, id?: string): Promise<Board> {
  if (page === "aluna") {
    const student = await api<Student>("student/dashboard");
    const { data } = await createClient()
      .from("challenge_ranking")
      .select("participant_id,full_name,total_points,rank_position,status")
      .order("rank_position");
    return { student, members: data ?? [], entries: student.activities ?? [] };
  }
  if (page === "resultados")
    return {
      members: [],
      entries: [],
      scores: await api<Score[]>("personal/final-scores"),
    };
  const members = await api<Member[]>("personal/dashboard");
  members.sort((a, b) => b.total_points - a.total_points);
  if (id) {
    if (!members.some((m) => m.participant_id === id))
      throw new Error("Participante não encontrada.");
    const { data, error } = await createClient()
      .from("point_logs")
      .select("id,activity_type,points,description,created_at")
      .eq("participant_id", id)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Não foi possível consultar o extrato.");
    return { members, entries: data ?? [] };
  }
  return { members, entries: [] };
}
type Actions = {
  busy: boolean;
  error: string;
  notice: string;
  save: (path: string, body: object, success: string) => Promise<void>;
};
function Evolution({
  student: s,
  members,
  entries,
  actions,
  nav,
}: {
  student: Student;
  members: Member[];
  entries: Entry[];
  actions: Actions;
  nav: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const done = s.status === "finished";
  const rank =
    members.find((m) => m.participant_id === s.participant_id)?.rank_position ??
    s.rank_position;
  return (
    <main className="evolution">
      <Heading
        tag="01  /  MINHA EVOLUÇÃO"
        title={"Olá, " + s.full_name.split(" ")[0] + "!"}
      >
        {done
          ? "Sua participação nesta edição foi concluída."
          : "Registre suas atividades e acompanhe seu desempenho."}
      </Heading>
      <ErrorBox error={actions.error} />
      {actions.notice && !done && (
        <div role="status" className="notice">
          {actions.notice}
        </div>
      )}
      <section className="box balance">
        <div className="tag">PONTUAÇÃO {done ? "FINAL" : "TOTAL"}</div>
        <div className="row">
          <strong>{s.total_points}</strong>
          <b>PTS</b>
          <b className="pill">{rank}º NO RANKING</b>
        </div>
      </section>
      {!done && (
        <section>
          <h2>Atividades de hoje</h2>
          <p>Registre o que você já concluiu.</p>
          {activities.map((a, i) => {
            const recorded = entries.some(
              (e) =>
                e.activity_type === a.key &&
                new Date(e.created_at).toDateString() ===
                  new Date().toDateString(),
            );
            return (
              <div className="box row activity" key={a.key}>
                <b>{number(i + 1)}</b>
                <strong>{a.title}</strong>
                <b>+{a.points} pts</b>
                <button
                  aria-label={(recorded ? "Feito: " : "Registrar: ") + a.title}
                  className={recorded ? "green" : ""}
                  disabled={actions.busy || recorded}
                  onClick={() =>
                    actions.save(
                      "student/activity",
                      { activity_type: a.key },
                      "Você ganhou " + a.points + " pontos",
                    )
                  }
                >
                  {recorded ? "✓ Feito" : "Registrar"}
                </button>
              </div>
            );
          })}
        </section>
      )}
      <section>
        <h2>Extrato de pontos</h2>
        <p>Últimos lançamentos e justificativas.</p>
        <History rows={entries} />
      </section>
      {done && (
        <div className="notice" role="status">
          desafio encerrado
        </div>
      )}
      <section>
        <h2>Ranking geral</h2>
        <p>Da maior para a menor pontuação.</p>
        <div className="box ranking">
          {!members.length && <p>Ranking indisponível no momento.</p>}
          {members.map((m) => {
            const me = m.participant_id === s.participant_id;
            return (
              <div
                className={"line row " + (me ? "me" : "")}
                key={m.participant_id}
              >
                <b>{number(m.rank_position)}</b>
                <div>
                  {m.full_name}
                  {me && "  ·  Você"}
                </div>
                {m.rank_position === 1 && <b className="cyan">LÍDER</b>}
                <strong>{m.total_points} pts</strong>
              </div>
            );
          })}
        </div>
      </section>
      <footer>
        {!done && (
          <button
            disabled={actions.busy}
            className="cta finish"
            onClick={() => dialog.current?.showModal()}
          >
            Finalizar desafio
          </button>
        )}
        {nav}
      </footer>
      <dialog ref={dialog} aria-labelledby="finish-title">
        <div className="tag">ENCERRAMENTO DEFINITIVO</div>
        <h2 id="finish-title">Deseja finalizar o desafio?</h2>
        <p>
          Você ainda poderá consultar seu saldo e seu extrato, mas não poderá
          registrar novas atividades.
        </p>
        <div className="row">
          <button
            className="cta cancel"
            onClick={() => dialog.current?.close()}
          >
            Não
          </button>
          <button
            className="cta finish"
            onClick={() => {
              dialog.current?.close();
              actions.save("student/finish", {}, "");
              window.scrollTo(0, 0);
            }}
          >
            Finalizar desafio
          </button>
        </div>
      </dialog>
    </main>
  );
}
function Management({ members, nav }: { members: Member[]; nav: ReactNode }) {
  const pending = members.filter(active),
    count = pending.length,
    total = members.length,
    closed = total - count;
  const stats = [
    ["Participantes", "Inscritas", total, "Inscritas nesta edição"],
    ["Em andamento", "Ativas", count, "Ainda registram atividades"],
    [
      "Encerraram",
      "Encerradas",
      closed,
      (total ? Math.round((100 * closed) / total) : 0) + "% da turma",
    ],
  ] as const;
  return (
    <main className="management">
      {nav}
      <Heading tag="04  /  GESTÃO DO DESAFIO" title="Painel do personal">
        <span className="desktop">
          Acompanhe o desempenho, revise lançamentos e confira quem já
          finalizou.
        </span>
        <span className="mobile">
          Acompanhe a pontuação e o encerramento das participantes.
        </span>
      </Heading>
      <section className="stats">
        {stats.map(([title, short, value, info]) => (
          <div className="box" key={short}>
            <div className="tag desktop">{title}</div>
            <strong>{number(value)}</strong>
            <b className="mobile">{short}</b>
            <p className="desktop">{info}</p>
          </div>
        ))}
      </section>
      <section>
        <h2>Participantes</h2>
        <p className="desktop">Classificação atual, com a líder em destaque.</p>
        <p className="mobile">Ordem atual de pontuação</p>
        <div className="box roster">
          <table>
            <thead>
              <tr>
                <th>POS.</th>
                <th>PARTICIPANTE</th>
                <th>STATUS</th>
                <th>PONTOS</th>
                <th>HISTÓRICO</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={m.participant_id}>
                  <td>{number(i + 1)}</td>
                  <td>
                    {m.full_name}
                    {!i && "  ·  Líder"}
                  </td>
                  <td>
                    <b className={"pill " + (active(m) ? "" : "green")}>
                      {active(m) ? "Ativo" : "Encerrado"}
                    </b>
                  </td>
                  <td>{m.total_points} pts</td>
                  <td>
                    <Link
                      href={"/desafio/personal/" + m.participant_id}
                      aria-label={"Ver extrato de " + m.full_name}
                    >
                      <span className="desktop">Ver e</span>
                      <span className="mobile">E</span>xtrato →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="box summary">
        <div className="tag desktop">Apuração final</div>
        <h2>
          {!total
            ? "Nenhuma participante inscrita"
            : count
              ? "Aguardando " +
                count +
                (count === 1 ? " encerramento" : " encerramentos")
              : "Todas as participantes encerraram o desafio."}
        </h2>
        {!!count && (
          <>
            <p>
              {new Intl.ListFormat("pt-BR").format(
                pending.map((m) => m.full_name),
              )}{" "}
              ainda {count === 1 ? "não finalizou" : "não finalizaram"} o
              desafio.
            </p>
            <p className="desktop">
              O resultado final será liberado quando todas tiverem encerrado.
            </p>
          </>
        )}
        {count || !total ? (
          <button disabled className="cta">
            Pontuações finais
          </button>
        ) : (
          <Link className="cta finish" href="/desafio/resultados">
            Pontuações finais
          </Link>
        )}
      </section>
    </main>
  );
}
function Audit({
  member: m,
  entries,
  actions,
}: {
  member: Member;
  entries: Entry[];
  actions: Actions;
}) {
  const [reduce, setReduce] = useState(true);
  async function adjust(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      f = new FormData(form);
    const points = Number(f.get("points")) * (reduce ? -1 : 1);
    const related = entries.find((e) => e.id === f.get("entry"));
    const reason =
      String(f.get("reason")).trim() +
      (related ? " — " + label(related) + " · " + stamp(related) : "");
    await actions.save(
      "personal/adjust-points",
      {
        participant_id: m.participant_id,
        points,
        reason,
        type: reduce ? "manual_deduction" : "manual_addition",
      },
      "Ajuste salvo.",
    );
  }
  return (
    <main>
      <Link className="back" href="/desafio/personal">
        ‹  Voltar às participantes
      </Link>
      <Heading tag="04  /  AUDITORIA" title={m.full_name}>
        Histórico individual e ajustes de pontuação.
      </Heading>
      <div className="audit">
        <div>
          <section className="box balance">
            <div className="tag">
              SALDO ATUAL  /  {active(m) ? "ATIVO" : "ENCERRADO"}
            </div>
            <strong>{m.total_points} PTS</strong>
          </section>
          <h2>Extrato de {m.full_name.split(" ")[0]}</h2>
          <History rows={entries} />
        </div>
        <form className="box" onSubmit={adjust}>
          <h2>Ajustar pontuação</h2>
          <p>O ajuste e a justificativa aparecem no extrato da aluna.</p>
          <div className="row">
            <button
              type="button"
              aria-pressed={reduce}
              onClick={() => setReduce(true)}
            >
              Reduzir pontos
            </button>
            <button
              type="button"
              aria-pressed={!reduce}
              onClick={() => setReduce(false)}
            >
              Atribuir pontos
            </button>
          </div>
          <label>
            Pontos
            <input
              required
              name="points"
              type="number"
              min="1"
              max="2147483647"
              placeholder="5"
            />
          </label>
          <label>
            Atividade vinculada (opcional)
            <select name="entry" defaultValue="">
              <option value="">Sem vínculo</option>
              {entries
                .filter((e) => !e.activity_type.startsWith("manual"))
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {label(e)} · {stamp(e)}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Justificativa obrigatória
            <input
              required
              name="reason"
              pattern=".*\S.*"
              placeholder="Descreva o motivo do ajuste"
            />
          </label>
          <ErrorBox error={actions.error} />
          {actions.notice && (
            <div className="notice" role="status">
              {actions.notice}
            </div>
          )}
          <button className="cta" disabled={actions.busy}>
            {actions.busy ? "Salvando…" : "Salvar ajuste"}
          </button>
        </form>
      </div>
    </main>
  );
}
function Results({ scores }: { scores: Score[] }) {
  return (
    <main>
      <Link className="back" href="/desafio/personal">
        ‹  Voltar ao painel
      </Link>
      <Heading tag="04  /  APURAÇÃO" title="Pontuações finais">
        Classificação definitiva · da maior para a menor pontuação.
      </Heading>
      <section className="box notice results">
        ✓  Todas as {scores.length} alunas encerraram o desafio.
        <Link href="#classificacao" className="cta finish">
          Pontuações finais
        </Link>
      </section>
      <section className="box" id="classificacao">
        <table>
          <thead>
            <tr>
              <th>Nome da Aluna</th>
              <th>Pontuação Final</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((s, i) => (
              <tr key={i}>
                <td>{s.full_name}</td>
                <td>{s.total_points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
function Dashboard({ page, id }: { page: string; id?: string }) {
  const [board, update] = useState<Board>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, notify] = useState("");
  useEffect(() => {
    let current = true;
    readBoard(page, id)
      .then((data) => {
        if (current) update(data);
      })
      .catch((e) => {
        if (current) fail(message(e));
      });
    return () => {
      current = false;
    };
  }, [page, id]);
  async function save(path: string, body: object, success: string) {
    if (busy) return;
    wait(true);
    fail("");
    notify("");
    try {
      await api(path, body);
      if (path === "auth/logout") {
        location.replace("/desafio");
        return;
      }
      try {
        update(await readBoard(page, id));
        notify(success);
      } catch {
        update(undefined);
        fail("Alteração salva. Recarregue para atualizar o painel.");
      }
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  if (!board)
    return (
      <main role="status">
        {error ? (
          <>
            <ErrorBox error={error} />
            <Link href="/desafio">Voltar ao acesso</Link>  · {" "}
            <button onClick={() => location.reload()}>Recarregar</button>
          </>
        ) : (
          "Carregando painel…"
        )}
      </main>
    );
  const actions = { busy, error, notice, save };
  const nav = (
    <nav>
      <Link href="/desafio/suporte">Suporte ↗</Link>
      <button disabled={busy} onClick={() => save("auth/logout", {}, "")}>
        {page === "aluna" ? "Sair da conta" : "Sair"}
      </button>
    </nav>
  );
  if (board.student)
    return (
      <Evolution
        student={board.student}
        entries={board.entries}
        members={board.members}
        actions={actions}
        nav={nav}
      />
    );
  if (board.scores) return <Results scores={board.scores} />;
  const member = board.members.find((m) => m.participant_id === id);
  if (member)
    return <Audit member={member} entries={board.entries} actions={actions} />;
  return (
    <>
      <ErrorBox error={error} />
      <Management members={board.members} nav={nav} />
    </>
  );
}
export default function ChallengePage() {
  const { tela = [] } = useParams<{ tela: string[] }>();
  const [page, id] = tela,
    admin = page === "personal" || page === "resultados";
  return (
    <div className={"steel " + (admin ? "admin" : "")}>
      <style>{styles}</style>
      <header>
        <div className="row">
          <div className="logo" aria-hidden="true" />
          <div>
            <small>THALISON DANTAS  /  PERSONAL TRAINER</small>
            <strong>Glúteo de Aço</strong>
          </div>
          <b>
            {admin && <span className="desktop">ÁREA DO PERSONAL</span>}
            <span className={admin ? "mobile" : ""}>EDIÇÃO 02</span>
          </b>
        </div>
      </header>
      {page === "suporte" ? (
        <Support />
      ) : page === "aluna" || admin ? (
        <Dashboard
          key={tela.join("/")}
          page={page}
          id={page === "personal" ? id : undefined}
        />
      ) : (
        <Login />
      )}
    </div>
  );
}
const styles = `@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=Inter:wght@400;500;600;700&display=swap');
.steel{
 --cyan:#50e0f0;--muted:#9eb0be;--line:#283943;--green:#50d888;--red:#f87078;--base:#0b0f12;--display:"Barlow Condensed","Arial Narrow",Impact,sans-serif;
 min-height:100dvh;background:var(--base);color:#f2f6f9;font:14px/1.4 Inter,Arial,sans-serif;overflow-wrap:anywhere;
 & :is(span,p,label,small){font-size:inherit;line-height:inherit}
 & :is(button,a){cursor:pointer}
 & button:disabled{cursor:default}
 & :is(button,a):enabled:hover,& a:hover{filter:brightness(1.12)}
 & a,.cyan,.tag{color:var(--cyan)}
 & a{font-weight:700}
 & .red{color:var(--red)}
 & .row,nav,.line{display:flex;align-items:center;gap:8px}
 & .mobile{display:none}
 & header{background:#0d1216}
 & header .row{height:65px;max-width:1120px;margin:auto;padding:0 32px;gap:12px}
 & .logo{flex:none;width:60px;height:34px;border-radius:4px;background:black url('/logo_karine.jpeg') -101px -14px/236px auto no-repeat}
 & header small{display:block;color:var(--muted);font-size:8px;letter-spacing:.8px;font-weight:500}
 & header strong{display:block;font-size:18px;margin-top:1px}
 & header b{margin-left:auto;font-size:9px;color:var(--cyan);letter-spacing:1px}
 & main{max-width:530px;padding:20px;margin:auto;font-size:13px}
 & .tag{font-size:10px;letter-spacing:1.6px;font-weight:700;text-transform:uppercase;white-space:pre-wrap}
 & h1,.balance strong,.stats strong,dialog h2{font:700 40px/1.08 var(--display);letter-spacing:-.5px;margin:6px 0 4px}
 & h2{font-size:18px;font-weight:700;line-height:25px}
 & p,small,footer,nav{color:var(--muted)}
 & section{margin-top:16px}
 & section>p,.audit form p,article p{font-size:12px;margin-top:2px}
 & .box,.tabs,input,select,.notice{background:#131c22;border:1px solid var(--line);border-radius:10px;padding:15px}
 & .cta{display:flex;align-items:center;justify-content:center;width:100%;background:var(--cyan);color:#030c10;border-radius:8px;min-height:42px;padding:8px 12px;font-weight:700}
 & .cta:disabled{opacity:.65}
 & .finish{background:var(--green)}
 & .cancel{background:var(--red)}
 & .notice{padding:12px;background:#173429;color:var(--green);font-size:14px;font-weight:700;margin-top:16px}
 & .bad{background:#351f26;color:#ff9698;font-size:13px}
 & .bad p{font-weight:400;font-size:12px;color:#e8babc;margin-top:4px}
 & .poster{background:center 30%/cover url('/logo_karine.jpeg');aspect-ratio:390/268;border-top:1px solid var(--cyan)}
 & .access,.help{max-width:480px;margin:auto}
 & .access main,.help{padding:24px 24px 50px;font-size:14px}
 & .access h1{font-size:32px}
 & .access form{display:grid;gap:19px;margin-top:19px}
 & .access .notice{margin:0;padding:11px}
 & .tabs{display:flex;padding:4px;gap:4px}
 & .tabs button{flex:1;border-radius:6px;font-size:13px;font-weight:700;height:32px;color:var(--muted)}
 & .tabs [aria-pressed=true]{background:#213c47;color:var(--cyan)}
 & label{display:block;font-size:13px;font-weight:500}
 & input,select{display:block;width:100%;height:45px;padding:0 12px;margin-top:7px;font-size:14px;font-weight:400;color:white}
 & input::placeholder{color:var(--muted)}
 & .password{position:relative}
 & .password input{padding-right:75px}
 & .password button{position:absolute;bottom:0;right:0;height:45px;padding:0 13px;font-size:11px;font-weight:700;color:var(--cyan)}
 & .forgot{text-align:right;font-weight:400;font-size:12px;justify-self:end}
 & .access .cta{height:45px}
 & footer{border-top:1px solid var(--line);margin-top:16px;padding-top:16px;font-size:12px}
 & .access footer{margin-top:19px;padding-top:19px}
 & .back{display:block;width:fit-content;margin-bottom:18px;font-size:13px}
 & .help h1{font-size:46px;line-height:1.03;margin:10px 0 8px;max-width:340px}
 & .help>h2{margin-top:16px;font-size:17px}
 & article{margin-top:9px;padding:13px}
 & article p{margin-top:4px}
 & #ajuda{background:#13262e;margin-top:18px}
 & #ajuda h2{margin:6px 0 4px;font-size:17px}
 & #ajuda:target{border-color:var(--cyan)}
 & .balance{background:#122c36;color:var(--cyan);border-color:#235262}
 & .balance .row{margin-top:8px}
 & .balance strong{color:#f2f6fa;font-size:52px;display:block;margin:0}
 & .balance b{font-size:12px}
 & .pill{margin-left:auto;background:#1b333d;color:var(--cyan);font-size:10px!important;border-radius:20px;padding:6px 9px;display:inline-block}
 & .activity{padding:9px;margin-top:8px;font-size:12px;min-height:47px;gap:9px}
 & .activity b{color:var(--cyan);font-size:11px;white-space:nowrap}
 & .activity b:first-child{border-radius:6px;background:#193039;padding:6px}
 & .activity b:last-of-type{margin-left:auto}
 & .activity button{padding:6px;font-size:10px;font-weight:700;color:var(--cyan);background:#20434e;border-radius:5px;white-space:nowrap}
 & .green{background:#1b352b!important;color:var(--green)!important}
 & .history,.ranking{padding:12px;margin-top:8px;max-height:255px;overflow:auto}
 & .line{justify-content:space-between;padding:8px 2px}
 & .line+.line,tr+tr,th{border-top:1px solid var(--line)}
 & .line small{display:block;margin-top:3px;font-size:11px}
 & .line b,.line strong{white-space:nowrap;font-size:12px}
 & .ranking{padding:9px;font-size:12px;font-weight:500}
 & .ranking .line{padding:6px 7px;gap:8px}
 & .ranking .me{background:#192830;border-radius:6px}
 & .ranking .line:first-child{padding-block:11px;background:#19343e;border-radius:6px;color:var(--cyan)}
 & .ranking .line div{margin-right:auto;color:#f2f6fa}
 & .ranking b{font-size:11px}
 & .ranking .cyan{font-size:10px;margin-right:8px}
 & .ranking strong{color:white}
 & nav{justify-content:space-between;font-size:12px;font-weight:500}
 & footer .cta{margin-bottom:16px;font-size:13px}
 & dialog{margin:auto;width:min(350px,calc(100% - 40px));background:#19232c;border:1px solid #365769;border-radius:10px;padding:18px;color:inherit}
 & dialog::backdrop{background:#05090ccc}
 & dialog h2{font-size:27px;margin:10px 0}
 & dialog .row{margin-top:12px}
 & dialog button{padding:6px}
 &.admin main{max-width:1120px;padding:32px}
 &.admin header b{font-size:11px}
 &.admin section,& .audit{margin-top:21px}
 &.admin .back{margin-bottom:21px}
 & .management nav{float:right;margin-top:32px;gap:18px;font-size:13px}
 & .stats,.audit{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
 & .stats .box{padding:16px}
 & .stats strong{display:block;font-size:37px;margin:7px 0 6px}
 & .stats p{font-size:12px}
 & .roster,#classificacao{padding:12px;margin-top:10px}
 & table{width:100%;text-align:left;font-size:14px}
 & th{color:var(--muted);font-size:11px;border-top:0;border-bottom:1px solid var(--line)}
 & td,th{padding:12px}
 & .roster th:first-child{width:72px}
 & .roster th:nth-child(3){width:152px}
 & .roster th:nth-child(4){width:102px}
 & .roster th:last-child{width:144px}
 & .roster tbody tr:first-child{background:#192c35}
 & td a{font-weight:500}
 & .summary{background:#102018}
 & .summary .tag{color:var(--green)}
 & .summary h2{margin:7px 0}
 & .summary p:first-of-type{font-size:13px;margin-bottom:6px}
 & :is(.summary,.results) .cta{margin-top:7px;width:fit-content;font-size:13px}
 & .summary button:disabled{background:#20382e;color:#b0c0b8;opacity:1}
 & .audit{grid-template-columns:minmax(0,1fr) minmax(0,1.07fr);gap:16px;align-items:start}
 & .audit .balance{margin:0 0 12px;padding:16px}
 & .audit strong{font-size:40px;margin-top:6px}
 & .audit form{padding:16px}
 & .audit form .row,.audit label,.audit .cta{margin-top:13px}
 & .audit .row button{flex:1;background:#1c323c;color:var(--cyan);padding:9px 3px;font-size:12px;font-weight:700;border-radius:6px}
 & .audit .row button:first-child{color:var(--red);background:#37242b}
 & .audit .row button[aria-pressed=true]{box-shadow:inset 0 0 0 1px currentColor}
 & .audit label{font-size:12px}
 & .audit input,.audit select{background:var(--base);height:38px;margin-top:4px;padding:0 9px;font-size:13px;color:var(--muted)}
 & .results{font-size:15px;padding:16px}
 & #classificacao{margin-top:21px}
 & #classificacao th:last-child{width:172px}
 @media(min-width:800px){
 & .access{max-width:1120px;display:grid;grid-template-columns:1.2fr 1fr;align-items:center;margin:clamp(20px,6vh,80px) auto;padding:0 32px;gap:4vw}
 & .poster{aspect-ratio:656/597;border:0}
 & .access main{width:100%;padding:24px 0}
 }
 @media(max-width:799px){
 & .desktop{display:none}
 & .mobile{display:inline}
 & header .row{padding:0 20px}
 &.admin header b{font-size:9px}
 &.admin main{padding:20px}
 &.admin section{margin-top:16px}
 & .management{display:flex;flex-direction:column}
 & .management nav{order:5;margin:16px 0 6px;font-size:12px}
 & .stats{gap:7px}
 & .stats .box{padding:9px;min-width:0}
 & .stats strong{color:var(--cyan);font-size:30px;margin:0}
 & .stats b{font-size:11px;color:var(--muted)}
 & .management section>p.mobile{display:block;margin-top:5px}
 & .roster{background:none;border:none;padding:0;margin-top:7px}
 & .roster :is(table,tbody){display:block}
 & .roster thead{display:none}
 & .roster tr{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:1px 10px;margin-bottom:7px;border-radius:9px;border:1px solid var(--line);padding:9px 10px;background:#131c22;font-size:13px;font-weight:700}
 & .roster tr:last-child{margin:0}
 & .roster td{grid-row:1/3;padding:0}
 & .roster td:first-child,.roster td a{font-size:11px;font-weight:700;color:var(--cyan)}
 & .roster td:nth-child(2){grid-area:1/2}
 & .roster td:nth-child(3){grid-area:2/2}
 & .roster .pill{background:none!important;color:var(--muted);padding:0;font-size:11px!important}
 & .summary{padding:13px}
 & .summary h2{font-size:16px;margin-top:0}
 & .summary p:first-of-type{font-size:12px}
 & .summary .cta{min-height:32px;font-size:12px;padding:7px 8px}
 & .audit{grid-template-columns:minmax(0,1fr)}
 & #classificacao th:last-child{width:38%}
 & #classificacao :is(th,td){padding:10px 6px}
 }
 @media(max-width:370px){
 & header .row{gap:7px;padding:0 12px}
 & header small{font-size:7px;letter-spacing:.25px}
 & .activity,.roster tr{gap:5px;padding:7px;font-size:11px}
 & .activity b{font-size:10px}
 & main,&.admin main{padding-inline:12px}
 & .stats .box{padding:7px}
 & .stats b{font-size:10px}
 }
}`;
