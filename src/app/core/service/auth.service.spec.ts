import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])],
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('stores the access token in session storage', () => {
    const token = 'eyJhbGciOiJub25lIn0.eyJyb2xfaWQiOjJ9.signature';
    service.setToken(token);

    expect(sessionStorage.getItem('accessToken')).toBe(token);
    expect(service.getToken()).toBe(token);
    expect(service.getTokenFromSessionStorage()).toBe(token);
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('rejects malformed access tokens as unauthenticated', () => {
    sessionStorage.setItem('accessToken', 'not-a-jwt');

    expect(service.isAuthenticated()).toBeFalse();
  });

  it('clears the session on logout', () => {
    sessionStorage.setItem(
      'accessToken',
      'eyJhbGciOiJub25lIn0.eyJyb2xfaWQiOjJ9.signature'
    );
    sessionStorage.setItem('token', 'legacy-token');
    sessionStorage.setItem('currentUser', '{"name":"User"}');

    service.logout();

    expect(sessionStorage.getItem('accessToken')).toBeNull();
    expect(sessionStorage.getItem('token')).toBeNull();
    expect(sessionStorage.getItem('currentUser')).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });
});
