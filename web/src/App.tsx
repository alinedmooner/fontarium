import { Title } from '@solidjs/meta';
import { Loading } from 'solid-js';
import { Router } from './router';

/**
 * Application root: mounts the router and a loading boundary for lazy routes.
 */
export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>Fontarium</Title>
          <Loading fallback={<main id="main" />}>{props.children}</Loading>
        </>
      )}
    </Router>
  );
}
