import { StoryPage } from '@/components/story/StoryPage';
import { analysis } from '@/lib/company';

export default function Page() {
  return <StoryPage analysis={analysis} />;
}
