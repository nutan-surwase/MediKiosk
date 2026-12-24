const API_BASE = '/api';
export function apiEnabled(){return import.meta.env.VITE_USE_API==='true';}
export async function apiRequest(path,{method='GET',body,headers={},signal}={}){try{const token=sessionStorage.getItem('medikiosk-api-token');const response=await fetch(`${API_BASE}${path}`,{method,signal,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{ }),...headers},body:body===undefined?undefined:JSON.stringify(body)});let data={};try{data=await response.json();}catch{}if(response.status===401){sessionStorage.removeItem('medikiosk-api-token');window.dispatchEvent(new CustomEvent('medikiosk-auth-expired'));}return response.ok?{data,error:null}:{data:null,error:data.error||`Request failed (${response.status})`,status:response.status};}catch(error){return {data:null,error:error?.message||'Network unavailable'};}}
export const apiClient={get:(path,opts)=>apiRequest(path,opts),post:(path,body,opts)=>apiRequest(path,{...opts,method:'POST',body}),patch:(path,body,opts)=>apiRequest(path,{...opts,method:'PATCH',body})};

export const apiServices={
  createCase:(payload)=>apiClient.post('/cases',payload),
  listCases:()=>apiClient.get('/cases'),
  getCase:(id)=>apiClient.get(`/cases/${encodeURIComponent(id)}`),
  caseAction:(id,action,payload={})=>apiClient.patch(`/cases/${encodeURIComponent(id)}/${action}`,payload),
  createBooking:(payload)=>apiClient.post('/bookings',payload),
  listBookings:()=>apiClient.get('/bookings'),
  rescheduleBooking:(id,slot)=>apiClient.patch(`/bookings/${encodeURIComponent(id)}/reschedule`,{slot}),
  cancelBooking:(id)=>apiClient.patch(`/bookings/${encodeURIComponent(id)}/cancel`,{}),
  saveConsultationDraft:(caseId,payload)=>apiClient.post(`/consultations/${encodeURIComponent(caseId)}/draft`,payload),
  finalizeConsultation:(caseId,payload)=>apiClient.post(`/consultations/${encodeURIComponent(caseId)}/finalize`,payload),
  getConsultations:(caseId)=>apiClient.get(`/consultations/${encodeURIComponent(caseId)}`),
  getNotifications:()=>apiClient.get('/notifications'),
  createXrayRequest:(payload)=>apiClient.post('/xray',payload),
};
