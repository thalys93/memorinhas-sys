import { Navigate } from 'react-router-dom';

/** Mantém links antigos de `/admin/lojas` funcionando após a unificação da rota. */
export function LegacyAdminStoreRedirect() {
  return <Navigate to="/admin/loja" replace />;
}
