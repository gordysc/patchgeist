import { useLibrary } from '../client/library';
import { StarButton } from './ReaderUI';
export default function Follow({ target, name }: { target: string; name: string }) {
  const { follows } = useLibrary();
  return <StarButton target={target} name={name} active={follows.includes(target)} />;
}
