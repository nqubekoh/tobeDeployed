import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';
import {LoginComponent} from './components/login/login.component';
import {AppComponent} from './app.component';


@NgModule({
  declarations: [
  ],
  imports: [
    BrowserModule,
    ReactiveFormsModule,
    AppComponent,
  ],
  providers: [],
  bootstrap: []
})
export class AppModule {}
