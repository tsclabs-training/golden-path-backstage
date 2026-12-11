export interface Config {
  app?: {
    signIn?: {
      /**
       * Offer GitHub on the sign-in page, next to Keycloak.
       * Needs auth.providers.github with a sign-in resolver.
       * @visibility frontend
       */
      github?: boolean;
    };
  };
}
