import { Meta, StoryObj } from '@storybook/react';

import { TablePrimaryLink } from '@/components/data-display/table-primary-link';
import { Button } from '@/components/ui/button';

import { Link } from './link';
import { proseLinkDecoration } from './link-decoration';

const meta: Meta<typeof Link> = {
  title: 'UI/Link',
  component: Link,
};

export default meta;

type Story = StoryObj<typeof Link>;

export const Default: Story = {
  args: {
    children: 'Link',
    to: '/',
  },
};

export const Contexts: Story = {
  render: () => (
    <div className="space-y-form">
      <p>
        Read the{' '}
        <Link to="#details" className={proseLinkDecoration}>
          inline guidance
        </Link>{' '}
        before continuing.
      </p>
      <Link to="#details" className="inline-flex min-h-touch items-center">
        Standalone details
      </Link>
      <div className="flex flex-wrap gap-toolbar">
        <Button variant="link" size="lg">
          Link action
        </Button>
        <Button variant="link" size="lg" asChild>
          <a href="#details">Linked action</a>
        </Button>
        <Button variant="link" size="lg" disabled>
          Disabled action
        </Button>
        <Button variant="link" size="lg" isLoading>
          Loading action
        </Button>
        <Button variant="link" size="lg" asChild disabled>
          <a href="#blocked">Disabled linked action</a>
        </Button>
        <Button variant="link" size="lg" asChild isLoading>
          <a href="#blocked">Loading linked action</a>
        </Button>
      </div>
      <TablePrimaryLink href="#details">Table identity</TablePrimaryLink>
      <TablePrimaryLink href="#details" underlineOnHover={false}>
        <div>
          <p className="group-hover:underline group-focus-visible:underline">
            Selective identity
          </p>
          <p>Supporting identity text</p>
        </div>
      </TablePrimaryLink>
    </div>
  ),
};
