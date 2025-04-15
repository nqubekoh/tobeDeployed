import { Injectable } from '@angular/core';
import { HttpClient} from '@angular/common/http';
import { Observable } from 'rxjs';
import { Login } from '../models/Login';

@Injectable({
  providedIn: 'root'
})
export class LoginService {

  private loginUrl = '/login';

  constructor(public http: HttpClient) {}

  // Login method that makes an HTTP POST request with login credentials
  public login(credentials: Login): Observable<any> {
    return this.http.post<any>(this.loginUrl, credentials);
  }

}
