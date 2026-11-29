import type { ReactNode } from 'react';

// 화면 표시 전용 부품과 문구 변환. 서버 상태나 권한 판단은 여기서 하지 않는다.

const ICON_PATHS: Record<string, ReactNode> = {
  arrow: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  pin: <><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  shield: <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />,
};

export function Icon({ name, size = 18 }: { name: keyof typeof ICON_PATHS; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICON_PATHS[name]}</svg>;
}

export function Brand() {
  return <span className="brand"><span className="brand-mark"><Icon name="arrow" size={16} /></span>옆자리</span>;
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'coral' | 'success' | 'danger'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/** 진행 단계 표시. current는 0부터 시작하는 현재 단계 번호다. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return <ol className="stepper" aria-label="진행 단계">
    {steps.map((step, index) => <li key={step} className={index <= current ? 'done' : ''} aria-current={index === current ? 'step' : undefined}>{step}</li>)}
  </ol>;
}

export const RIDER_STEPS = ['희망 등록', '운전자 선택', '탑승 확인', '도착'];

const seoulTime = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
const seoulDate = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });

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
      <p className="hint">신고 내용은 운영자만 봐요. 위급하면 먼저 112나 119에 연락하세요.</p>
      <button type="submit" className="btn btn-primary" disabled={busy}>신고 접수</button>
    </form>
  </details>;
}
