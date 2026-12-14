import { definePage } from '@openelement/router';

export function HomePage(props: { cloud: boolean }) {
  return (
    <main class='home'>
      <section class='intro'>
        <span class='example'>A full-stack SaaS example by openElement</span>
        <h1>From brief<br />to <em>delivery.</em></h1>
        <p>Track studio projects, assign team members and review file versions before handing work to clients.</p>
        <div class='actions'>
          <a class='primary' href='/demo/'>Open workspace</a>
          <a href='https://github.com/open-element/openelement-saas'>View source</a>
        </div>
        <p class='hint'>Demo data stays in this browser. <a href='/demo/notes.html'>Try local notes</a></p>
        {props.cloud ? (
          <div class='actions account-links'>
            <a href='/login'>Sign in</a>
            <a href='/signup'>Create account</a>
          </div>
        ) : null}
      </section>
      <div class='folio' aria-hidden='true'>
        <div class='paper'>
          <strong>Cover proof</strong>
          <span>Version 03 · Approved</span>
          <p>“The warmer sky works.<br />Let’s print this one.”</p>
        </div>
        <div class='print'><img src='/dunes.svg' alt='' />Dunes / 06</div>
        <div class='folder'>Field studies</div>
      </div>
      <section class='reference'>
        <h2>Inside the source</h2>
        <p>
          <a href='https://github.com/open-element/openelement-saas/blob/main/app/routes/notes.tsx'>Server rendering</a>
          Render personal notes on each request.
        </p>
        <p>
          <a href='https://github.com/open-element/openelement-saas/blob/main/app/islands/notes-live.tsx'>Interactive islands</a>
          Connect live updates to the notes list.
        </p>
        <p>
          <a href='https://github.com/open-element/openelement-saas/blob/main/app/routes/workspaces.tsx'>Server actions</a>
          Handle forms to create or join a workspace.
        </p>
      </section>
    </main>
  );
}

export default definePage(HomePage, {
  props: () => ({ cloud: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) }),
  head: { title: 'openElement Workspace · Full-stack SaaS example' },
});
