import { UserList } from '@/features/users/components/user-list';
import { useSession } from '@/lib/session/session-provider';

// The key drops page state when the signed-in actor changes.
const UserListPage = () => {
  const { actor } = useSession();

  return (
    <div key={actor?.id}>
      <UserList />
    </div>
  );
};

export default UserListPage;
