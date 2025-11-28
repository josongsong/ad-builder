"""
PhotoShot Generation API v1
RFC-based Pipeline Integration
"""
import uuid
import base64
import json
import asyncio
from typing import Any, Dict, AsyncGenerator, Optional
from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import ValidationError

from ...infrastructure.schemas.photoshot import PhotoShotGenerateRequest, PhotoShotGenerateResponse
from ...infrastructure.schemas.canvas_input import CanvasInput
from ...service.pipeline.orchestrator import orchestrator
from ...infrastructure.storage.image_storage import image_storage
from ...service.openai_service import openai_service

router = APIRouter(prefix="/photoshots", tags=["photoshots"])


async def _analyze_text_content_intent(
    content: str,
    prompt: str,
    brand_tone: Optional[str] = None
) -> Dict[str, Any]:
    """
    attributes.content의 의도를 LLM으로 분석하여 처리 방식을 결정
    
    Args:
        content: attributes.content 값
        prompt: attributes.prompt 값
        brand_tone: 브랜드 톤 (선택적)
    
    Returns:
        {
            "render_as_text": bool,  # 실제 텍스트로 렌더링할지 여부
            "final_content": Optional[str],  # 최종 텍스트 내용 (None이면 렌더링 안 함)
            "style_notes": Optional[str],  # 스타일/톤/느낌 정보
            "reasoning": str  # 분석 근거
        }
    """
    if not content or not content.strip():
        return {
            "render_as_text": False,
            "final_content": None,
            "style_notes": None,
            "reasoning": "content가 비어있음"
        }
    
    content = content.strip()
    
    # 간단한 휴리스틱으로 명확한 경우 빠르게 처리
    # 매우 짧고 구체적인 텍스트는 그대로 렌더링
    if len(content) <= 50 and not any(keyword in content.lower() for keyword in [
        "font", "typography", "style", "color", "톤", "느낌", "스타일"
    ]):
        # 명확한 실제 텍스트로 판단
        return {
            "render_as_text": True,
            "final_content": content,
            "style_notes": prompt if prompt else None,
            "reasoning": "짧고 구체적인 텍스트로 판단"
        }
    
    # LLM으로 분석
    try:
        system_instruction = """당신은 광고 텍스트 분석 전문가입니다. 
주어진 content가 실제로 이미지에 렌더링할 텍스트인지, 아니면 스타일/톤/느낌을 설명하는 메타데이터인지 판단하세요.

분석 기준:
1. 실제 텍스트: 구체적인 문구, CTA, 제품명, 브랜드명 등 (예: "지금 바로 구매하세요!", "NEW", "50% OFF")
2. 스타일 설명: 폰트, 색상, 톤, 느낌 등을 설명하는 메타데이터 (예: "bold modern sans-serif font", "vibrant colors", "트렌디한 느낌")

응답 형식 (JSON):
{
    "render_as_text": boolean,  // 실제 텍스트로 렌더링할지 여부
    "final_content": string | null,  // 렌더링할 텍스트 (render_as_text가 true일 때)
    "style_notes": string | null,  // 스타일/톤 정보 (렌더링에 참고)
    "reasoning": string  // 판단 근거
}

만약 render_as_text가 true이면 final_content에 실제 렌더링할 텍스트를 제공하세요.
만약 content가 스타일 설명이지만 실제 텍스트로 변환 가능하면, 브랜드 톤과 prompt를 참고하여 적절한 텍스트를 생성하세요."""
        
        user_prompt = f"""다음 content와 prompt를 분석해주세요:

Content: "{content}"
Prompt: "{prompt}"
Brand Tone: {brand_tone or "없음"}

이 content가 실제로 이미지에 렌더링할 텍스트인지, 아니면 스타일/톤 설명인지 판단하고, 
필요하면 브랜드 톤과 prompt를 참고하여 적절한 텍스트를 생성하세요."""
        
        result_text = await openai_service.generate_with_flash(
            prompt=user_prompt,
            system_instruction=system_instruction,
            response_mime_type="application/json"
        )
        
        import json
        analysis = json.loads(result_text)
        
        # 기본값 보장
        render_as_text = analysis.get("render_as_text", False)
        final_content = analysis.get("final_content")
        style_notes = analysis.get("style_notes")
        reasoning = analysis.get("reasoning", "LLM 분석 완료")
        
        # render_as_text가 true인데 final_content가 없으면 원본 content 사용
        if render_as_text and not final_content:
            final_content = content
        
        print(f"[TextContentAnalyzer] 분석 완료:")
        print(f"  - Content: '{content[:50]}...'")
        print(f"  - Render as Text: {render_as_text}")
        print(f"  - Final Content: '{final_content[:50] if final_content else None}...'")
        print(f"  - Reasoning: {reasoning}")
        
        return {
            "render_as_text": render_as_text,
            "final_content": final_content.strip() if final_content else None,
            "style_notes": style_notes,
            "reasoning": reasoning
        }
        
    except Exception as e:
        print(f"[TextContentAnalyzer] LLM 분석 실패, 휴리스틱 사용: {e}")
        import traceback
        traceback.print_exc()
        
        # LLM 실패 시 휴리스틱으로 폴백
        # 스타일 키워드가 많으면 스타일 설명으로 판단
        style_keywords = [
            "font", "typography", "serif", "sans-serif", "script",
            "bold", "italic", "elegant", "premium", "sophisticated",
            "advertisement text", "ad text", "call-to-action",
            "style", "color", "gold", "silver", "white", "black",
            "shadow", "glow", "embossed", "foil", "metallic",
            "톤", "느낌", "스타일", "폰트", "색상"
        ]
        
        content_lower = content.lower()
        is_style_description = any(keyword in content_lower for keyword in style_keywords)
        
        if is_style_description or len(content.split()) > 10:
            return {
                "render_as_text": False,
                "final_content": None,
                "style_notes": content,
                "reasoning": f"휴리스틱: 스타일 설명으로 판단 (키워드: {is_style_description})"
            }
        else:
            return {
                "render_as_text": True,
                "final_content": content,
                "style_notes": prompt if prompt else None,
                "reasoning": "휴리스틱: 실제 텍스트로 판단"
            }


def _determine_text_intent(prompt: str) -> Optional[str]:
    """
    텍스트 요소의 의도를 파악하여 content를 결정 (prompt만 있는 경우)
    
    Returns:
        - 실제 텍스트로 렌더링할 내용이면 해당 문자열 반환
        - 스타일 설명만이면 None 반환 (렌더링 안 함)
    """
    if not prompt or not prompt.strip():
        return None
    
    prompt_lower = prompt.lower().strip()
    
    # 스타일 설명 키워드들 (이 키워드가 있으면 스타일 설명으로 판단)
    style_keywords = [
        "font", "typography", "serif", "sans-serif", "script",
        "bold", "italic", "elegant", "premium", "sophisticated",
        "advertisement text", "ad text", "call-to-action",
        "style", "color", "gold", "silver", "white", "black",
        "shadow", "glow", "embossed", "foil", "metallic",
        "korean beauty style", "tiktok", "social media",
        "eye-catching", "attention-grabbing", "trendy",
        "unreadable", "blur", "low resolution", "small font",
        "굉장히", "프로모션을", "잘하는", "텍스트로",  # 한국어 스타일 설명 패턴
        "으로", "스타일", "폰트", "색상"
    ]
    
    # prompt가 스타일 설명인지 확인
    is_style_description = any(keyword in prompt_lower for keyword in style_keywords)
    
    # prompt 길이와 구조 분석
    prompt_words = prompt.split()
    word_count = len(prompt_words)
    
    # 스타일 설명 특징:
    # - 키워드가 많거나
    # - 문장이 길거나 (20단어 이상)
    # - 쉼표로 구분된 여러 속성들이 있거나
    has_multiple_attributes = prompt.count(",") >= 2
    
    if is_style_description or word_count > 15 or has_multiple_attributes:
        # 스타일 설명으로 판단 → 렌더링 안 함
        return None
    
    # 실제 텍스트로 판단되는 경우:
    # - 짧고 구체적인 문구 (20단어 이하)
    # - 스타일 키워드가 적음
    # - 실제 광고 문구처럼 보임
    if word_count <= 10 and not is_style_description:
        # prompt를 실제 텍스트로 사용
        return prompt.strip()
    
    # 애매한 경우는 None 반환 (렌더링 안 함)
    return None


async def _convert_to_canvas_input(payload: Dict[str, Any]) -> CanvasInput:
    """
    클라이언트 요청 형식을 CanvasInput으로 변환
    
    클라이언트 형식:
    - canvas: { id, name, width, height, x, y, prompt, negative_prompt, ... }
    - elements: [{ id, type, title, offset, size, z_index, attributes, ... }]
    
    CanvasInput 형식:
    - canvas: { id, width, height, aspect_ratio, global_prompt, negative_prompt }
    - objects: [{ id, type, role, bbox, z_index, prompt, ... }]
    """
    from ...infrastructure.schemas.canvas_input import Canvas, CanvasObject, BBox
    
    canvas_data = payload.get("canvas", {})
    elements_data = payload.get("elements", [])
    
    # Canvas 변환
    canvas = Canvas(
        id=canvas_data.get("id", "canvas"),
        width=int(canvas_data.get("width", 400)),
        height=int(canvas_data.get("height", 400)),
        aspect_ratio=None,  # 자동 계산됨
        global_prompt=canvas_data.get("prompt", ""),
        negative_prompt=canvas_data.get("negative_prompt", "")
    )
    
    # BrandProfile 변환 (brand, model_ethnicity, mood가 있으면)
    brand_profile = None
    brand_tone = canvas_data.get("brand")
    model_ethnicity = canvas_data.get("model_ethnicity")
    mood = canvas_data.get("mood")
    
    if brand_tone or model_ethnicity or mood:
        # tone을 조합 (brand + mood)
        tone_parts = []
        if brand_tone:
            tone_parts.append(brand_tone)
        if mood:
            tone_parts.append(mood)
        if model_ethnicity:
            tone_parts.append(f"{model_ethnicity} model")
        
        tone = ", ".join(tone_parts) if tone_parts else "professional"
        
        from ...infrastructure.schemas.canvas_input import BrandProfile
        brand_profile = BrandProfile(
            id=canvas_data.get("id", "canvas"),
            tone=tone,
            primary_colors=[]  # TODO: 색상 팔레트 지원 필요시 추가
        )
    
    # Objects 변환
    objects = []
    for elem in elements_data:
        # 요소 타입 매핑
        elem_type = elem.get("type", "image")
        if elem_type == "image":
            obj_type = "image_subject"
        elif elem_type == "text":
            obj_type = "text_block"
        else:
            obj_type = elem_type
        
        # 바운딩 박스 변환 (offset + size -> bbox)
        offset = elem.get("offset", {})
        size = elem.get("size", {})
        
        bbox = BBox(
            x=int(offset.get("x", 0)),
            y=int(offset.get("y", 0)),
            w=int(size.get("width", 100)),
            h=int(size.get("height", 100))
        )
        
        # 속성에서 prompt 추출
        attributes = elem.get("attributes", {})
        prompt = attributes.get("prompt") or ""
        
        # text_block의 경우 의도 파악하여 content 결정
        content = None
        copy_fixed = False
        if obj_type == "text_block":
            explicit_content = attributes.get("content")
            
            if explicit_content and explicit_content.strip():
                # content가 있으면 LLM으로 의도 분석
                brand_tone = canvas_data.get("brand")
                analysis = await _analyze_text_content_intent(
                    content=explicit_content,
                    prompt=prompt,
                    brand_tone=brand_tone
                )
                
                if analysis["render_as_text"]:
                    # 실제 텍스트로 렌더링
                    content = analysis["final_content"]
                    copy_fixed = True  # 명시적으로 지정된 텍스트이므로 고정
                    # style_notes가 있으면 prompt에 반영할 수 있음
                    if analysis.get("style_notes"):
                        prompt = f"{prompt}, {analysis['style_notes']}" if prompt else analysis["style_notes"]
                else:
                    # 스타일 설명이므로 렌더링 안 함
                    content = None
                    # style_notes를 prompt에 반영
                    if analysis.get("style_notes"):
                        prompt = f"{prompt}, {analysis['style_notes']}" if prompt else analysis["style_notes"]
            else:
                # content가 없으면 prompt 분석하여 의도 파악
                content = _determine_text_intent(prompt)
        
        # Reference image 처리 (base64 또는 URL)
        reference_image_url = None
        mood_reference_image = attributes.get("mood_reference_image")
        if mood_reference_image:
            # base64 이미지인 경우 그대로 사용, URL인 경우도 그대로 사용
            reference_image_url = mood_reference_image
        
        obj = CanvasObject(
            id=elem.get("id", ""),
            type=obj_type,
            role=None,  # TODO: role 매핑 필요시 추가
            bbox=bbox,
            z_index=elem.get("z_index", 0),
            prompt=prompt,
            content=content,
            copy_fixed=copy_fixed,
            reference_image_url=reference_image_url
        )
        objects.append(obj)
    
    return CanvasInput(
        canvas=canvas,
        objects=objects,
        brand_profile=brand_profile
    )


@router.post("/generate", response_model=PhotoShotGenerateResponse)
async def generate_photoshot(request: PhotoShotGenerateRequest) -> PhotoShotGenerateResponse:
    """
    PhotoShot 이미지 생성 요청 (RFC Pipeline 기반)
    
    RFC의 전체 파이프라인을 실행:
    Step 0: Normalization & Validation
    Step 2: Object Prompt Director (Gemini 2.5 Flash)
    Step 3: Global Director (Gemini 2.5 Pro)
    Step 4: Generation Engine (Nano Banana Pro / Gemini 3)
    
    클라이언트에서 생성한 UUID를 받고, 서버에서도 고유 UUID를 생성하여 관리합니다.
    출력 이미지는 서버 UUID 기반으로 저장됩니다.
    """
    try:
        # 클라이언트 요청 ID 추출
        client_request_id = request.client_request_id
        
        # 페이로드 전체 접근 (확장 필드 포함)
        payload: Dict[str, Any] = request.model_dump(exclude_none=True)
        
        # 서버 작업 ID 생성 (이미지 저장 경로에 사용)
        server_task_id = str(uuid.uuid4())
        
        # CanvasInput 스키마로 변환
        # 클라이언트 요청 형식 (canvas, elements)을 CanvasInput 형식으로 변환
        try:
            canvas_input = await _convert_to_canvas_input(payload)
        except Exception as parse_error:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid canvas input format: {str(parse_error)}"
            )
        
        # RFC 파이프라인 실행
        # TODO: 백그라운드 작업 큐로 이동 (Celery, RQ 등)
        try:
            result = await orchestrator.execute_pipeline(
                canvas_input=canvas_input,
                draft_mode=False  # Final 모드로 생성
            )
            
            # 미디어 타입 확인
            media_type = result.get("media_type", "image")
            
            # 저장 경로 초기화
            saved_paths = []
            item_count = 0
            
            # 메타데이터 공통 정보
            common_metadata = {
                "client_request_id": client_request_id,
                "server_task_id": server_task_id,
                "canvas_id": canvas_input.canvas.id,
                "canvas_size": f"{canvas_input.canvas.width}x{canvas_input.canvas.height}",
                "object_count": len(canvas_input.objects),
                "generation_spec": result["spec"],
                "final_prompt": result["spec"].get("prompt", ""),
                "negative_prompt": result["spec"].get("negative_prompt", ""),
                "warnings": result["warnings"],
                "history": result.get("history", {})
            }
            
            print(f"\n💾 저장: server/output/{server_task_id}/")
            if client_request_id:
                print(f"   Client Request ID: {client_request_id}")
            
            if media_type == "video":
                # 동영상 저장
                video_path = image_storage.save_video(
                    video_bytes=result["video"],
                    job_id=server_task_id,
                    metadata={
                        **common_metadata,
                        "media_type": "video",
                        "video_format": result.get("video_format", "mp4")
                    },
                    format=result.get("video_format", "mp4")
                )
                saved_paths = [video_path]
                item_count = 1
                print(f"   ✅ 동영상 저장 완료")
            else:
                # 이미지 저장
                saved_paths = image_storage.save_images(
                    images=result["images"],
                    job_id=server_task_id,
                    metadata={
                        **common_metadata,
                        "media_type": "image"
                    }
                )
                item_count = len(saved_paths)
                print(f"   ✅ {item_count}개 이미지 저장 완료")
            
            return PhotoShotGenerateResponse(
                client_request_id=client_request_id,
                server_task_id=server_task_id,
                status="completed",
                message=f"{media_type} 생성 완료. {item_count}개 저장됨.",
                estimated_time=0,
                image_count=item_count
            )
        
        except Exception as pipeline_error:
            # 파이프라인 실패 시 에러 응답
            return PhotoShotGenerateResponse(
                client_request_id=client_request_id,
                server_task_id=server_task_id,
                status="failed",
                message=f"Pipeline 실행 실패: {str(pipeline_error)}",
                estimated_time=0
            )
        
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"서버 오류: {str(e)}")


@router.post("/generate-stream")
async def generate_photoshot_stream(request: PhotoShotGenerateRequest):
    """
    PhotoShot 이미지 생성 요청 (SSE 스트리밍 버전)
    
    각 프로세싱 단계마다 SSE 이벤트를 전송합니다:
    - step_started: 단계 시작
    - step_completed: 단계 완료
    - step_progress: 단계 진행 중 (선택적)
    - pipeline_completed: 전체 파이프라인 완료
    - error: 에러 발생
    """
    async def event_stream() -> AsyncGenerator[str, None]:
        """SSE 이벤트 스트림 생성"""
        try:
            # 클라이언트 요청 ID 추출
            client_request_id = request.client_request_id
            
            # 페이로드 전체 접근 (확장 필드 포함)
            payload: Dict[str, Any] = request.model_dump(exclude_none=True)
            
            # 서버 작업 ID 생성 (이미지 저장 경로에 사용)
            server_task_id = str(uuid.uuid4())
            
            # 초기 이벤트 전송
            yield f"data: {json.dumps({'type': 'pipeline_started', 'server_task_id': server_task_id, 'client_request_id': client_request_id})}\n\n"
            
            # CanvasInput 스키마로 변환
            try:
                canvas_input = await _convert_to_canvas_input(payload)
            except Exception as parse_error:
                error_event = {
                    "type": "error",
                    "step": "validation",
                    "message": f"Invalid canvas input format: {str(parse_error)}"
                }
                yield f"data: {json.dumps(error_event)}\n\n"
                return
            
            # 이벤트 큐 생성
            event_queue = asyncio.Queue()
            
            async def event_callback(event: Dict[str, Any]):
                """이벤트 콜백 함수"""
                await event_queue.put(event)
            
            # 파이프라인 실행 (백그라운드 태스크)
            pipeline_task = asyncio.create_task(
                _run_pipeline_with_events(
                    canvas_input=canvas_input,
                    server_task_id=server_task_id,
                    client_request_id=client_request_id,
                    event_callback=event_callback
                )
            )
            
            # 이벤트 스트리밍
            pipeline_done = False
            consecutive_timeouts = 0
            max_timeouts = 6000  # 최대 타임아웃 횟수 (600초 = 10분)
            
            while not pipeline_done:
                try:
                    # 이벤트 큐에서 이벤트 가져오기 (타임아웃 설정)
                    event = await asyncio.wait_for(event_queue.get(), timeout=0.1)
                    consecutive_timeouts = 0  # 이벤트 수신 시 타임아웃 카운터 리셋
                    
                    # 파이프라인 완료 이벤트 확인
                    if event.get("type") == "pipeline_completed" or event.get("type") == "pipeline_failed":
                        pipeline_done = True
                    
                    # SSE 형식으로 이벤트 전송
                    yield f"data: {json.dumps(event)}\n\n"
                    
                except asyncio.TimeoutError:
                    consecutive_timeouts += 1
                    
                    # 타임아웃 시 파이프라인 완료 여부 확인
                    if pipeline_task.done():
                        pipeline_done = True
                        try:
                            result = await pipeline_task
                            if result.get("error"):
                                error_event = {
                                    "type": "error",
                                    "step": "pipeline",
                                    "message": result["error"]
                                }
                                yield f"data: {json.dumps(error_event)}\n\n"
                        except Exception as e:
                            error_event = {
                                "type": "error",
                                "step": "pipeline",
                                "message": str(e)
                            }
                            yield f"data: {json.dumps(error_event)}\n\n"
                    elif consecutive_timeouts >= max_timeouts:
                        # 너무 많은 타임아웃 발생 시 강제 종료
                        pipeline_done = True
                        timeout_event = {
                            "type": "error",
                            "step": "stream",
                            "message": "이벤트 스트림 타임아웃"
                        }
                        yield f"data: {json.dumps(timeout_event)}\n\n"
                    continue
            
            # 남은 이벤트 처리
            while not event_queue.empty():
                try:
                    event = event_queue.get_nowait()
                    yield f"data: {json.dumps(event)}\n\n"
                except asyncio.QueueEmpty:
                    break
            
        except Exception as e:
            error_event = {
                "type": "error",
                "step": "stream",
                "message": f"스트림 오류: {str(e)}"
            }
            yield f"data: {json.dumps(error_event)}\n\n"
    
    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


async def _run_pipeline_with_events(
    canvas_input: CanvasInput,
    server_task_id: str,
    client_request_id: str,
    event_callback
) -> Dict[str, Any]:
    """이벤트 콜백과 함께 파이프라인 실행"""
    try:
        result = await orchestrator.execute_pipeline(
            canvas_input=canvas_input,
            draft_mode=False,
            event_callback=event_callback
        )
        
        # 미디어 타입 확인
        media_type = result.get("media_type", "image")
        
        # 저장 경로 초기화
        saved_paths = []
        item_count = 0
        
        # 메타데이터 공통 정보
        common_metadata = {
            "client_request_id": client_request_id,
            "server_task_id": server_task_id,
            "canvas_id": canvas_input.canvas.id,
            "canvas_size": f"{canvas_input.canvas.width}x{canvas_input.canvas.height}",
            "object_count": len(canvas_input.objects),
            "generation_spec": result["spec"],
            "final_prompt": result["spec"].get("prompt", ""),
            "negative_prompt": result["spec"].get("negative_prompt", ""),
            "warnings": result["warnings"],
            "history": result.get("history", {})
        }
        
        print(f"\n💾 저장: server/output/{server_task_id}/")
        if client_request_id:
            print(f"   Client Request ID: {client_request_id}")
        
        if media_type == "video":
            # 동영상 저장
            video_path = image_storage.save_video(
                video_bytes=result["video"],
                job_id=server_task_id,
                metadata={
                    **common_metadata,
                    "media_type": "video",
                    "video_format": result.get("video_format", "mp4")
                },
                format=result.get("video_format", "mp4")
            )
            saved_paths = [video_path]
            item_count = 1
            print(f"   ✅ 동영상 저장 완료")
        else:
            # 이미지 저장
            saved_paths = image_storage.save_images(
                images=result["images"],
                job_id=server_task_id,
                metadata={
                    **common_metadata,
                    "media_type": "image"
                }
            )
            item_count = len(saved_paths)
            print(f"   ✅ {item_count}개 이미지 저장 완료")
        
        # 최종 완료 이벤트 전송
        await event_callback({
            "type": "pipeline_completed",
            "step": "all",
            "server_task_id": server_task_id,
            "client_request_id": client_request_id,
            "status": "completed",
            "media_type": media_type,
            "message": f"{media_type} 생성 완료. {item_count}개 저장됨.",
            "count": item_count,
            "saved_paths": saved_paths
        })
        
        return {
            "success": True,
            "server_task_id": server_task_id,
            "media_type": media_type,
            "count": item_count
        }
        
    except Exception as pipeline_error:
        # 파이프라인 실패 시 에러 이벤트 전송
        await event_callback({
            "type": "pipeline_failed",
            "step": "pipeline",
            "server_task_id": server_task_id,
            "client_request_id": client_request_id,
            "status": "failed",
            "message": f"Pipeline 실행 실패: {str(pipeline_error)}"
        })
        
        return {
            "success": False,
            "error": str(pipeline_error)
        }


@router.get("/{server_task_id}/images/{image_index}")
async def get_generated_image(server_task_id: str, image_index: int):
    """
    생성된 이미지 조회
    
    Args:
        server_task_id: 서버 작업 ID
        image_index: 이미지 인덱스 (1부터 시작)
    """
    output_dir = image_storage.get_output_dir()
    
    # server_task_id로 시작하는 폴더 찾기
    matching_folders = [
        folder for folder in output_dir.iterdir()
        if folder.is_dir() and server_task_id in folder.name
    ]
    
    if not matching_folders:
        raise HTTPException(status_code=404, detail=f"작업 ID를 찾을 수 없습니다: {server_task_id}")
    
    # 가장 최근 폴더 사용 (타임스탬프가 포함되어 있으므로)
    task_folder = sorted(matching_folders, reverse=True)[0]
    
    # 이미지 파일 찾기 (image_XX_*.png 형식)
    image_files = sorted([
        f for f in task_folder.glob(f"image_{image_index:02d}_*.png")
    ])
    
    if not image_files:
        raise HTTPException(
            status_code=404,
            detail=f"이미지 {image_index}를 찾을 수 없습니다. 작업 ID: {server_task_id}"
        )
    
    # 가장 최근 이미지 파일 반환
    image_path = image_files[-1]
    
    return FileResponse(
        path=str(image_path),
        media_type="image/png",
        filename=image_path.name
    )


@router.get("/{server_task_id}/video")
async def get_generated_video(server_task_id: str):
    """
    생성된 동영상 조회
    
    Args:
        server_task_id: 서버 작업 ID
    """
    output_dir = image_storage.get_output_dir()
    
    # server_task_id로 시작하는 폴더 찾기
    matching_folders = [
        folder for folder in output_dir.iterdir()
        if folder.is_dir() and server_task_id in folder.name
    ]
    
    if not matching_folders:
        raise HTTPException(status_code=404, detail=f"작업 ID를 찾을 수 없습니다: {server_task_id}")
    
    # 가장 최근 폴더 사용 (타임스탬프가 포함되어 있으므로)
    task_folder = sorted(matching_folders, reverse=True)[0]
    
    # 동영상 파일 찾기 (video_*.mp4 형식)
    video_files = sorted([
        f for f in task_folder.glob("video_*.mp4")
    ])
    
    if not video_files:
        raise HTTPException(
            status_code=404,
            detail=f"동영상을 찾을 수 없습니다. 작업 ID: {server_task_id}"
        )
    
    # 가장 최근 동영상 파일 반환
    video_path = video_files[-1]
    
    return FileResponse(
        path=str(video_path),
        media_type="video/mp4",
        filename=video_path.name
    )

