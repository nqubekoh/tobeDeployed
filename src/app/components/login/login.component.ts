import {Component, OnInit} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {Login} from '../../models/Login';
import {LoginService} from '../../services/loginService';
import {HttpClientModule} from '@angular/common/http';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  imports: [
    ReactiveFormsModule,HttpClientModule
  ],
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit{
  loginInformationForm: FormGroup = new FormGroup({});
  login: Login = { emailAddress: '', password: '' };

  constructor(public loginService: LoginService) {
  }
  ngOnInit(){
    this.buildForm();
  }

  buildForm(){
    this.loginInformationForm = new FormGroup ({
      emailAddress: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
      password: new FormControl("", { nonNullable: true, validators: [Validators.required] })
    });
  }

  submit(){
    this.login = this.loginInformationForm.value;
    if (this.loginInformationForm.valid) {
      const credentials :Login = this.login;
      this.loginService.login(credentials).subscribe({
        complete(): void {},
        next: () => {console.log('Login successful');},
        error: (error) => {
          if (error.status === 400 || error.status === 403) {
            console.error('Invalid email or password');
          }
          else {
            console.error('Unexpected error:', error);
          }
        }
      });
    }
  }
}
