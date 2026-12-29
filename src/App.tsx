import BloomPrototype from './Prototype';
import ProductApp from './ProductApp';

export default function App() {
  if (typeof window !== 'undefined' && window.location.pathname === '/prototype') {
    return <BloomPrototype />;
  }
  return <ProductApp />;
}
