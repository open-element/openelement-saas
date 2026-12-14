import { definePage } from '@openelement/router';

export function HomePage(props: { cloud: boolean }) {
  return (
    <main class='home'>
      <section class='intro'>
        <h1>openElement<br /><em>full-stack SaaS</em><br />example</h1>
        <p>Explore the source for accounts, team permissions, private files, real-time notes and payments.</p>
        {props.cloud ? (
          <div class='actions'>
            <a class='primary' href='/login'>Sign in</a>
            <a href='/signup'>Create account</a>
          </div>
        ) : (
          <div>
            <a class='primary' href='https://github.com/open-element/openelement-saas'>Explore the code</a>
          </div>
        )}
        <p class='hint'>
          Browser-only demos · <a href='/demo/'>Client review</a> and <a href='/demo/notes.html'>Notes</a>
          <br />The review workflow runs locally without a backend.
        </p>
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
        <h2>Inside the app</h2>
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
