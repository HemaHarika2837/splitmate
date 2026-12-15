import { Redirect } from 'expo-router';
import { useApp } from '@/context/AppContext';

/** Entry route: send signed-in users to the dashboard, everyone else to the welcome screen. */
export default function Index() {
  const { user } = useApp();
  return <Redirect href={user ? '/home' : '/welcome'} />;
}
