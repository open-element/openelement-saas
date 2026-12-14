import { definePage } from '@openelement/router';

export function HomePage(props: { cloud: boolean }) {
  return (
    <main class='home'>
      <section class='intro'>
        <h1>Project notes<br />and <em>files.</em></h1>
        <p>Keep meeting notes, decisions and reference files together. Pick up where you left off.</p>
        {props.cloud ? (
          <div class='actions'>
            <a class='primary' href='/login'>Sign in</a>
            <a href='/signup'>Create account</a>
          </div>
        ) : (
          <div>
            <a class='primary' href='/demo/'>Try the workspace</a>
            <p class='hint'>No account needed. Changes stay in this browser.</p>
          </div>
        )}
      </section>
      <div class='folio' aria-hidden='true'>
        <div class='paper'>
          <strong>Studio notes</strong>
          <span>Friday review</span>
          <ul>
            <li>Choose the cover photo</li>
            <li>Review the final draft</li>
            <li>Share with the team</li>
          </ul>
        </div>
        <div class='print'><img src='/dunes.svg' alt='' />Dunes / 06</div>
        <div class='folder'>Field studies</div>
      </div>
    </main>
  );
}

export default definePage(HomePage, {
  props: () => ({ cloud: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) }),
  head: { title: 'openElement Workspace' },
});
