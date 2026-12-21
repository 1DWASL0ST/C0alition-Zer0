import {request,ApiError} from './client';
import {getToken,storeSession,clearSession} from './tokenStore';

export type AuthUser={id:string|number;username:string;email?:string;role?:string};
export type AuthResponse=AuthUser&{token:string;userId:string;user:AuthUser};

export async function loginUser(username:string,password:string):Promise<AuthResponse> {
  const data=await request<any>('/api/login','POST',{username,password},false);
  const raw=data?.user??data;
  const id=raw?.id??data?.userId;
  if(typeof data?.token!=='string'||!data.token||id==null||typeof raw?.username!=='string')throw new ApiError(502,'Некорректный ответ авторизации');
  const user:AuthUser={id,username:raw.username,...(typeof raw.email==='string'?{email:raw.email}:{}),...(typeof raw.role==='string'?{role:raw.role}:{})};
  await storeSession(data.token,user,String(id));
  return {...user,token:data.token,userId:String(id),user};
}
export {getToken};
export const logoutUser=clearSession;
