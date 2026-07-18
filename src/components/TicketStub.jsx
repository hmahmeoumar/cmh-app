import React from "react";

export default function TicketStub({ number, specialtyName }) {
  return (
    <div className="cmh-ticket">
      <div className="cmh-ticket-notch cmh-ticket-notch-r" />
      <div className="cmh-ticket-notch cmh-ticket-notch-l" />
      <div className="cmh-ticket-label">قافلة الحضر الطبية</div>
      <div className="cmh-ticket-spec">{specialtyName}</div>
      <div className="cmh-ticket-number" dir="ltr">{number}</div>
      <div className="cmh-ticket-foot">احتفظ بهذه الورقة ليوم العلاج</div>
    </div>
  );
}
