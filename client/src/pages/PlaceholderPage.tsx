import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { EmptyState } from '../components/common';
import { Button } from '../components/ui';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <EmptyState
      icon={<Wrench className="h-7 w-7" />}
      title={title}
      description={description}
      action={
        <Link to="/catalog">
          <Button>Перейти в каталог</Button>
        </Link>
      }
    />
  );
}
