import { SeoStrategy } from '@core/seo/seo.strategy';

import { jwtInterceptor } from '@core/interceptors/jwt.interceptor';
import { errorInterceptor } from '@core/interceptors/error.interceptor';

import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';

import { ROUTES } from './app.routes';

import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';

import { provideRouter, TitleStrategy } from '@angular/router';

import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

// PrimeNG ramps derived from the app tokens in styles.css (primary = --color-primary).
const PokemonAura = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#fdf3f2',
      100: '#fae1df',
      200: '#f4c2bf',
      300: '#ea958f',
      400: '#dd5f58',
      500: '#be2e29',
      600: '#a82520',
      700: '#9a211d',
      800: '#7e1c19',
      900: '#661916',
      950: '#3b0b09',
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f6f7f9',
          100: '#f0f2f5',
          200: '#e3e6ea',
          300: '#cdd2d9',
          400: '#848c98',
          500: '#5b636f',
          600: '#474e59',
          700: '#30353d',
          800: '#1f2329',
          900: '#14171c',
          950: '#0f1115',
        },
      },
      dark: {
        surface: {
          0: '#ffffff',
          50: '#f4f5f7',
          100: '#eceef1',
          200: '#c9cdd4',
          300: '#b1b7c1',
          400: '#8e95a1',
          500: '#646c79',
          600: '#353c47',
          700: '#1d222a',
          800: '#161a20',
          900: '#0f1115',
          950: '#0a0b0e',
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    MessageService,
    provideRouter(ROUTES),
    { provide: TitleStrategy, useClass: SeoStrategy },
    provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor])),
    provideBrowserGlobalErrorListeners(),
    providePrimeNG({
      theme: {
        preset: PokemonAura,
        options: {
          darkModeSelector: '.dark',
          cssLayer: {
            name: 'primeng',
            order: 'theme, base, primeng, components, utilities',
          },
        },
      },
    }),
  ],
};
