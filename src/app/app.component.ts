import {Component, OnInit} from '@angular/core';
import {LoginComponent} from './components/login/login.component';
import {SelfieCaptureComponent} from './components/selfie-capture/selfie-capture.component';

@Component({
  selector: 'app-root',
  imports: [SelfieCaptureComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  standalone: true
})
export class AppComponent implements OnInit{
  title = 'tobeDeployed';

  ngOnInit(): void {

  }
}
