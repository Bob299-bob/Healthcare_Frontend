import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProviderTimeOff } from './provider-time-off';

describe('ProviderTimeOff', () => {
  let component: ProviderTimeOff;
  let fixture: ComponentFixture<ProviderTimeOff>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProviderTimeOff]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProviderTimeOff);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
