import { OAuth2 } from '@backstage/core-app-api';
import { SignInPage } from '@backstage/core-components';
import {
  ApiBlueprint,
  BackstageIdentityApi,
  coreApis,
  createApiRef,
  createFrontendModule,
  OpenIdConnectApi,
  ProfileInfoApi,
  SessionApi,
  useApi,
} from '@backstage/frontend-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { githubAuthApiRef } from '@backstage/core-plugin-api';
import type { SignInPageProps } from '@backstage/core-plugin-api';

// Keycloak is wired up through the generic OIDC provider (auth.providers.oidc)
export const keycloakAuthApiRef = createApiRef<
  OpenIdConnectApi & ProfileInfoApi & BackstageIdentityApi & SessionApi
>().with({
  id: 'auth.keycloak',
  pluginId: 'app',
});

const keycloakAuthApi = ApiBlueprint.make({
  name: 'keycloak',
  params: defineParams =>
    defineParams({
      api: keycloakAuthApiRef,
      deps: {
        discoveryApi: coreApis.discovery,
        oauthRequestApi: coreApis.internal.oauthRequest,
        configApi: coreApis.config,
      },
      factory: ({ discoveryApi, oauthRequestApi, configApi }) =>
        OAuth2.create({
          configApi,
          discoveryApi,
          oauthRequestApi,
          provider: {
            id: 'oidc',
            title: 'Keycloak',
            icon: () => null,
          },
          environment: configApi.getOptionalString('auth.environment'),
          defaultScopes: ['openid', 'profile', 'email'],
        }),
    }),
});

const keycloakProvider = {
  id: 'keycloak-auth-provider',
  title: 'Keycloak',
  message: 'Sign in using Keycloak',
  apiRef: keycloakAuthApiRef,
};

// GitHub sign-in through auth.providers.github, switched on with app.signIn.github
const githubProvider = {
  id: 'github-auth-provider',
  title: 'GitHub',
  message: 'Sign in using GitHub',
  apiRef: githubAuthApiRef,
};

const KeycloakSignInPage = (props: SignInPageProps) => {
  const configApi = useApi(coreApis.config);
  // Offer guest login only in local development; the guest provider refuses
  // to sign anyone in outside of development
  const guestEnabled =
    configApi.has('auth.providers.guest') &&
    configApi.getOptionalString('auth.environment') === 'development';
  const githubEnabled =
    configApi.getOptionalBoolean('app.signIn.github') ?? false;

  return (
    <SignInPage
      {...props}
      providers={[
        keycloakProvider,
        ...(githubEnabled ? [githubProvider] : []),
        ...(guestEnabled ? ['guest' as const] : []),
      ]}
    />
  );
};

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => KeycloakSignInPage,
  },
});

export const authModule = createFrontendModule({
  pluginId: 'app',
  extensions: [keycloakAuthApi, signInPage],
});
