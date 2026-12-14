import { definePage } from '@openelement/router';

export function HomePage(props: { cloud: boolean }) {
  return (
    <main class='home'>
      <section class='intro'>
        <h1>Designs for<br /><em>approval.</em></h1>
        <p>Try a design studio’s client review. Add an image or PDF, upload a revision, leave feedback and approve the final file. Then export the delivery checklist.</p>
        {props.cloud ? (
          <div class='actions'>
            <a class='primary' href='/login'>Sign in</a>
            <a href='/signup'>Create account</a>
          </div>
        ) : (
          <div>
            <a class='primary' href='/demo/'>Try a client review</a>
            <p class='hint'>Saved in this browser only. No invitations or cloud sync.</p>
          </div>
        )}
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
        <h2>Build with openElement</h2>
        <p>
          This full-stack SaaS reference app includes code for accounts, team permissions,
          private files, real-time notes and payments.
        </p>
        <a href='/demo/notes.html'>Try local notes</a>
      </section>
    </main>
  );
}

export default definePage(HomePage, {
  props: () => ({ cloud: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) }),
  head: { title: 'openElement Workspace' },
});
