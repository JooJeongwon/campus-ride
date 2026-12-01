import type { ReactNode } from 'react';

// 화면 표시 전용 부품과 문구 변환. 서버 상태나 권한 판단은 여기서 하지 않는다.

const ICON_PATHS: Record<string, ReactNode> = {
  pin: <><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>,
};

export function Icon({ name, size = 18 }: { name: keyof typeof ICON_PATHS; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICON_PATHS[name]}</svg>;
}

/** 옆자리의 무당벌레 마크. */
export function Ladybug({ size = 32 }: { size?: number }) {
  return <svg className="ladybug" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M19 8c-2-4-5-5-7-5" stroke="#15191D" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M29 8c2-4 5-5 7-5" stroke="#15191D" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="24" cy="13" r="8" fill="#15191D" />
    <circle cx="20.5" cy="10.5" r="1.4" fill="#fff" /><circle cx="27.5" cy="10.5" r="1.4" fill="#fff" />
    <circle cx="24" cy="28" r="17" fill="#E23D2D" />
    <path d="M24 11.5v33.5" stroke="#15191D" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="15.5" cy="22" r="3.2" fill="#15191D" /><circle cx="32.5" cy="22" r="3.2" fill="#15191D" />
    <circle cx="13.5" cy="31.5" r="2.8" fill="#15191D" /><circle cx="34.5" cy="31.5" r="2.8" fill="#15191D" />
    <circle cx="18.5" cy="39" r="2.3" fill="#15191D" /><circle cx="29.5" cy="39" r="2.3" fill="#15191D" />
  </svg>;
}

export function Brand() {
  return <span className="brand"><Ladybug size={30} />옆자리</span>;
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'red' | 'success'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/** 진행 단계 표시. current는 0부터 시작하는 현재 단계 번호다. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return <ol className="stepper" aria-label="진행 단계">
    {steps.map((step, index) => <li key={step} className={index <= current ? 'done' : ''} aria-current={index === current ? 'step' : undefined}>{step}</li>)}
  </ol>;
}

/** 번호가 붙은 안내 목록. 첫 항목만 빨갛게 강조한다. */
export function NumberedSteps({ items, row = false }: { items: Array<[string, string]>; row?: boolean }) {
  return <ol className={row ? 'steps steps-row' : 'steps'}>
    {items.map(([title, text]) => <li key={title}><span className="steps-title">{title}</span><span className="hint">{text}</span></li>)}
  </ol>;
}

/** 탑승자 진행 화면의 차량·도착 정보. 서버 응답의 activeRequest.live 값이 있으면 그 값을 쓴다. */
export type LiveTripInfo = {
  etaMinutes: number;
  driverRating: number;
  vehicle: { model: string; color: string; identifier: string };
  remainingSeats: number;
};

/** 서버가 값을 보내기 전까지 쓰는 예시 값. */
export const LIVE_TRIP_SAMPLE: LiveTripInfo = {
  etaMinutes: 3,
  driverRating: 4.9,
  vehicle: { model: '현대 아반떼', color: '흰색', identifier: '12가 3456' },
  remainingSeats: 2,
};

export const RIDER_STEPS = ['희망 등록', '운전자 선택', '탑승 확인', '도착'];

const seoulTime = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
const seoulDate = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });

/** "오후 2:30" 형태의 한국 시간. */
export function timeLabel(timestamp: number) {
  return seoulTime.format(new Date(timestamp));
}
export function dateLabel(timestamp: number) {
  return seoulDate.format(new Date(timestamp));
}

const AFFILIATION: Record<string, string> = { VERIFIED: '학생 확인 완료', PENDING: '학생 확인 대기', EXPIRED: '학생 확인 만료', REJECTED: '학생 확인 반려' };
const DEPARTMENT: Record<string, string> = { VERIFIED: '학과 확인 완료', UNVERIFIED: '학과 미확인', UNKNOWN: '학과 미확인' };
const VEHICLE: Record<string, string> = { VERIFIED: '차량 승인 완료', PENDING: '차량 승인 대기', EXPIRED: '차량 승인 만료', REJECTED: '차량 승인 반려' };
const REQUEST: Record<string, string> = {
  REQUESTED: '수락 대기', ACCEPTED: '탑승 확정', BOARDED: '탑승 확인', REJECTED: '거절됨', CANCELLED: '취소됨',
  EXPIRED: '만료됨', NO_SHOW: '미탑승', COMPLETED: '완료', ABORTED: '중단됨',
};
const TRIP: Record<string, string> = { OPEN: '모집 중', IN_PROGRESS: '운행 중', COMPLETED: '운행 완료', CANCELLED: '운행 취소', EXPIRED: '운행 만료', ABORTED: '운행 중단' };
const REPORT: Record<string, string> = { OPEN: '접수', IN_REVIEW: '검토 중', RESOLVED: '처리 완료', DISMISSED: '기각' };

// 모르는 코드는 숨기지 않고 그대로 보여 준다. 서버가 새 상태를 추가해도 화면에서 사라지지 않게 하기 위해서다.
export const affiliationLabel = (status: string) => AFFILIATION[status] ?? `학생 확인 ${status}`;
export const departmentLabel = (status: string) => DEPARTMENT[status] ?? `학과 ${status}`;
export const vehicleLabel = (status: string) => VEHICLE[status] ?? `차량 ${status}`;
export const requestStatusLabel = (status: string) => REQUEST[status] ?? status;
export const tripStatusLabel = (status: string) => TRIP[status] ?? status;
export const reportStatusLabel = (status: string) => REPORT[status] ?? status;
export const okTone = (status: string): 'success' | 'neutral' => (status === 'VERIFIED' ? 'success' : 'neutral');

export const REPORT_CATEGORIES = ['약속 장소에 오지 않음', '위험한 운전', '불쾌한 언행', '돈이나 대가 요구', '기타'];

/** 신고 양식. category와 description 이름으로 FormData를 넘긴다. */
export function ReportForm({ label, busy, onSubmit }: { label: string; busy: boolean; onSubmit: (form: FormData) => void }) {
  return <details className="report">
    <summary>{label}</summary>
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(new FormData(event.currentTarget)); }}>
      <fieldset className="chips">
        <legend>무슨 일이 있었나요?</legend>
        {REPORT_CATEGORIES.map((category, index) => <label className="chip" key={category}>
          <input type="radio" name="category" value={category} required={index === 0} />{category}
        </label>)}
      </fieldset>
      <label className="field">내용 <textarea name="description" maxLength={2000} placeholder="있었던 일을 적어 주세요" required /></label>
      <p className="hint">신고 내용은 운영자만 봅니다. 위급하면 먼저 112나 119에 연락하세요.</p>
      <button type="submit" className="btn btn-primary" disabled={busy}>신고 접수</button>
    </form>
  </details>;
}
