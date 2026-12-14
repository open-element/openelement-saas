import { defineIslandConfig } from '@openelement/router';

export const openElement = defineIslandConfig({
  tag: 'app-layout',
  root: 'shadow',
});

export default function AppLayout() {
  return (
    <div part='shell'>
      <header part='header'>
        <a href='/' part='brand'>
          <img src='/mark.svg' width='30' height='30' alt='' />
          openElement
          <span part='product'>Workspace</span>
        </a>
        <a part='nav' href='/demo/'>Open demo</a>
      </header>
      <slot></slot>
      <footer part='footer'>
        <span>openElement Workspace</span>
        <a part='nav' href='https://github.com/open-element/openelement-saas'>Source code</a>
      </footer>
    </div>
  );
}
