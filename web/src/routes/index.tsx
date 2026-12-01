import { Title } from '@solidjs/meta';

/**
 * Home page: names the product and says what it does.
 */
export default function Home() {
  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Fontarium</Title>
      <h1>Fontarium</h1>
      <p>Preview your own fonts in real layouts, compare them and pair them.</p>
    </main>
  );
}
