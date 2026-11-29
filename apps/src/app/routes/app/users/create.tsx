import { UserCreate } from '@/features/users/components/user-create';
import { useSession } from '@/lib/session/session-provider';

const UserCreatePage = () => {
  const { actor } = useSession();

  return (
    <div key={actor?.id}>
      <UserCreate />
    </div>
  );
};

export default UserCreatePage;
