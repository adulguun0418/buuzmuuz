#include "TextService.h"

#include <wrl/client.h>

#include <new>

#include "DisplayAttribute.h"
#include "EditSession.h"
#include "Engine.h"
#include "Globals.h"

using Microsoft::WRL::ComPtr;

TextService::TextService() { DllAddRef(); }
TextService::~TextService() { DllRelease(); }

// ---- IUnknown

STDMETHODIMP TextService::QueryInterface(REFIID riid, void** ppv) {
    if (!ppv) return E_INVALIDARG;
    *ppv = nullptr;
    if (riid == IID_IUnknown || riid == IID_ITfTextInputProcessor || riid == IID_ITfTextInputProcessorEx) {
        *ppv = static_cast<ITfTextInputProcessorEx*>(this);
    } else if (riid == IID_ITfKeyEventSink) {
        *ppv = static_cast<ITfKeyEventSink*>(this);
    } else if (riid == IID_ITfCompositionSink) {
        *ppv = static_cast<ITfCompositionSink*>(this);
    } else if (riid == IID_ITfThreadMgrEventSink) {
        *ppv = static_cast<ITfThreadMgrEventSink*>(this);
    } else if (riid == IID_ITfDisplayAttributeProvider) {
        *ppv = static_cast<ITfDisplayAttributeProvider*>(this);
    }
    if (!*ppv) return E_NOINTERFACE;
    AddRef();
    return S_OK;
}

STDMETHODIMP_(ULONG) TextService::AddRef() { return static_cast<ULONG>(InterlockedIncrement(&ref_)); }

STDMETHODIMP_(ULONG) TextService::Release() {
    const LONG r = InterlockedDecrement(&ref_);
    if (r == 0) delete this;
    return static_cast<ULONG>(r);
}

// ---- Activation

STDMETHODIMP TextService::Activate(ITfThreadMgr* threadMgr, TfClientId clientId) {
    return ActivateEx(threadMgr, clientId, 0);
}

STDMETHODIMP TextService::ActivateEx(ITfThreadMgr* threadMgr, TfClientId clientId, DWORD) {
    if (!threadMgr) return E_INVALIDARG;
    threadMgr_ = threadMgr;
    threadMgr_->AddRef();
    clientId_ = clientId;

    ComPtr<ITfKeystrokeMgr> keystrokeMgr;
    if (FAILED(threadMgr_->QueryInterface(IID_PPV_ARGS(&keystrokeMgr))) ||
        FAILED(keystrokeMgr->AdviseKeyEventSink(clientId_, static_cast<ITfKeyEventSink*>(this), TRUE))) {
        Deactivate();
        return E_FAIL;
    }

    ComPtr<ITfSource> source;
    if (SUCCEEDED(threadMgr_->QueryInterface(IID_PPV_ARGS(&source)))) {
        source->AdviseSink(IID_ITfThreadMgrEventSink, static_cast<ITfThreadMgrEventSink*>(this),
                           &threadMgrCookie_);
    }

    ComPtr<ITfCategoryMgr> categoryMgr;
    if (SUCCEEDED(CoCreateInstance(CLSID_TF_CategoryMgr, nullptr, CLSCTX_INPROC_SERVER,
                                   IID_PPV_ARGS(&categoryMgr)))) {
        categoryMgr->RegisterGUID(GUID_BuuzDisplayAttribute, &underlineAtom_);
    }
    return S_OK;
}

STDMETHODIMP TextService::Deactivate() {
    FinishComposition();
    ReleaseComposition();
    if (threadMgr_) {
        ComPtr<ITfKeystrokeMgr> keystrokeMgr;
        if (SUCCEEDED(threadMgr_->QueryInterface(IID_PPV_ARGS(&keystrokeMgr)))) {
            keystrokeMgr->UnadviseKeyEventSink(clientId_);
        }
        if (threadMgrCookie_ != TF_INVALID_COOKIE) {
            ComPtr<ITfSource> source;
            if (SUCCEEDED(threadMgr_->QueryInterface(IID_PPV_ARGS(&source)))) {
                source->UnadviseSink(threadMgrCookie_);
            }
            threadMgrCookie_ = TF_INVALID_COOKIE;
        }
        threadMgr_->Release();
        threadMgr_ = nullptr;
    }
    clientId_ = TF_CLIENTID_NULL;
    return S_OK;
}

// ---- Keys

static bool IsModifierKey(WPARAM vk) {
    switch (vk) {
        case VK_SHIFT: case VK_LSHIFT: case VK_RSHIFT:
        case VK_CONTROL: case VK_LCONTROL: case VK_RCONTROL:
        case VK_MENU: case VK_LMENU: case VK_RMENU:
        case VK_LWIN: case VK_RWIN: case VK_CAPITAL: case VK_NUMLOCK: case VK_SCROLL:
            return true;
        default:
            return false;
    }
}

static bool KeyDown(int vk) { return (GetKeyState(vk) & 0x8000) != 0; }

// Letters are read from the key's position as on a US keyboard (the profile
// also asks Windows to use the US layout for every other key).
TextService::Action TextService::Classify(WPARAM vk, wchar_t* ch) const {
    const bool composing = composition_ != nullptr;
    if (IsModifierKey(vk)) return Action::None;
    if (!KeyDown(VK_CONTROL) && !KeyDown(VK_MENU)) {
        const bool shift = KeyDown(VK_SHIFT);
        const bool caps = (GetKeyState(VK_CAPITAL) & 1) != 0;
        if (vk >= 'A' && vk <= 'Z') {
            *ch = (shift != caps) ? static_cast<wchar_t>(vk) : static_cast<wchar_t>(vk + (L'a' - L'A'));
            return Action::Compose;
        }
        if (vk == VK_OEM_7) {
            *ch = shift ? L'"' : L'\'';
            return Action::Compose;
        }
        if (composing && vk == VK_OEM_MINUS && !shift && buuz::ContinuesWord(raw_, L'-')) {
            *ch = L'-';  // the hyphen in "t-s"
            return Action::Compose;
        }
        if (composing && vk == VK_BACK) return Action::Backspace;
        if (composing && vk == VK_ESCAPE) return Action::Escape;
    }
    return composing ? Action::Finish : Action::None;
}

STDMETHODIMP TextService::OnSetFocus(BOOL) { return S_OK; }

STDMETHODIMP TextService::OnTestKeyDown(ITfContext*, WPARAM wParam, LPARAM, BOOL* eaten) {
    if (!eaten) return E_INVALIDARG;
    wchar_t ch = 0;
    const Action action = Classify(wParam, &ch);
    if (action == Action::Finish) {
        // Finish the word now, then let the app handle the key (space, Return,
        // punctuation, arrows, shortcuts…) in the usual way.
        FinishComposition();
        *eaten = FALSE;
        return S_OK;
    }
    *eaten = (action != Action::None);
    return S_OK;
}

STDMETHODIMP TextService::OnKeyDown(ITfContext* context, WPARAM wParam, LPARAM, BOOL* eaten) {
    if (!eaten) return E_INVALIDARG;
    *eaten = FALSE;
    wchar_t ch = 0;
    const Action action = Classify(wParam, &ch);
    if (action == Action::Finish) {
        FinishComposition();
        return S_OK;
    }
    if (action == Action::None || !context) return S_OK;

    *eaten = TRUE;
    ComPtr<TextService> self(this);
    ComPtr<ITfContext> ctx(context);
    RunEditSession(context, clientId_, [self, ctx, action, ch](TfEditCookie ec) {
        self->HandleKey(ec, ctx.Get(), action, ch);
    });
    return S_OK;
}

STDMETHODIMP TextService::OnTestKeyUp(ITfContext*, WPARAM wParam, LPARAM, BOOL* eaten) {
    if (!eaten) return E_INVALIDARG;
    wchar_t ch = 0;
    *eaten = (Classify(wParam, &ch) == Action::Compose);
    return S_OK;
}

STDMETHODIMP TextService::OnKeyUp(ITfContext* context, WPARAM wParam, LPARAM lParam, BOOL* eaten) {
    return OnTestKeyUp(context, wParam, lParam, eaten);
}

STDMETHODIMP TextService::OnPreservedKey(ITfContext*, REFGUID, BOOL* eaten) {
    if (eaten) *eaten = FALSE;
    return S_OK;
}

// ---- Composition

void TextService::HandleKey(TfEditCookie ec, ITfContext* context, Action action, wchar_t ch) {
    switch (action) {
        case Action::Compose:
            // After "t-", a letter other than s keeps "т-" and starts a new word.
            if (!raw_.empty() && !buuz::ContinuesWord(raw_, ch)) EndComposition(ec);
            raw_ += ch;
            break;
        case Action::Backspace:  // edits the typed Latin, not the Cyrillic
            if (!raw_.empty()) raw_.pop_back();
            break;
        case Action::Escape:  // keep the word as typed, in Latin
            if (composition_) SetCompositionText(ec, raw_, false);
            EndComposition(ec);
            return;
        default:
            return;
    }
    if (raw_.empty()) {
        if (composition_) SetCompositionText(ec, L"", false);
        EndComposition(ec);
        return;
    }
    if (!composition_ && !StartComposition(ec, context)) {
        raw_.clear();
        return;
    }
    SetCompositionText(ec, buuz::ConvertWord(raw_), true);
}

bool TextService::StartComposition(TfEditCookie ec, ITfContext* context) {
    ComPtr<ITfInsertAtSelection> insert;
    ComPtr<ITfContextComposition> contextComposition;
    ComPtr<ITfRange> range;
    ComPtr<ITfComposition> composition;
    if (FAILED(context->QueryInterface(IID_PPV_ARGS(&insert))) ||
        FAILED(context->QueryInterface(IID_PPV_ARGS(&contextComposition))) ||
        FAILED(insert->InsertTextAtSelection(ec, TF_IAS_QUERYONLY, nullptr, 0, &range)) ||
        FAILED(contextComposition->StartComposition(ec, range.Get(), static_cast<ITfCompositionSink*>(this),
                                                    &composition)) ||
        !composition) {
        return false;
    }
    composition_ = composition.Detach();
    compositionContext_ = context;
    compositionContext_->AddRef();
    return true;
}

void TextService::SetCompositionText(TfEditCookie ec, const std::wstring& text, bool underline) {
    if (!composition_ || !compositionContext_) return;
    ComPtr<ITfRange> range;
    if (FAILED(composition_->GetRange(&range))) return;
    range->SetText(ec, 0, text.c_str(), static_cast<LONG>(text.size()));
    SetUnderline(ec, compositionContext_, range.Get(), underline);

    // Caret after the word.
    ComPtr<ITfRange> caret;
    if (SUCCEEDED(range->Clone(&caret)) && SUCCEEDED(caret->Collapse(ec, TF_ANCHOR_END))) {
        TF_SELECTION selection = {};
        selection.range = caret.Get();
        selection.style.ase = TF_AE_NONE;
        selection.style.fInterimChar = FALSE;
        compositionContext_->SetSelection(ec, 1, &selection);
    }
}

void TextService::SetUnderline(TfEditCookie ec, ITfContext* context, ITfRange* range, bool on) {
    ComPtr<ITfProperty> property;
    if (!context || FAILED(context->GetProperty(GUID_PROP_ATTRIBUTE, &property))) return;
    if (on && underlineAtom_ != TF_INVALID_GUIDATOM) {
        VARIANT value;
        VariantInit(&value);
        value.vt = VT_I4;
        value.lVal = static_cast<LONG>(underlineAtom_);
        property->SetValue(ec, range, &value);
    } else {
        property->Clear(ec, range);
    }
}

void TextService::EndComposition(TfEditCookie ec) {
    if (composition_) {
        ComPtr<ITfRange> range;
        if (SUCCEEDED(composition_->GetRange(&range))) {
            SetUnderline(ec, compositionContext_, range.Get(), false);
        }
        composition_->EndComposition(ec);
    }
    ReleaseComposition();
}

void TextService::FinishComposition() {
    if (!composition_ || !compositionContext_) return;
    ComPtr<TextService> self(this);
    ComPtr<ITfContext> ctx(compositionContext_);
    RunEditSession(ctx.Get(), clientId_, [self](TfEditCookie ec) { self->EndComposition(ec); });
}

void TextService::ReleaseComposition() {
    if (composition_) {
        composition_->Release();
        composition_ = nullptr;
    }
    if (compositionContext_) {
        compositionContext_->Release();
        compositionContext_ = nullptr;
    }
    raw_.clear();
}

// The app ended the composition itself (click elsewhere, focus change…). The
// converted text stays in the document; only the underline is removed.
STDMETHODIMP TextService::OnCompositionTerminated(TfEditCookie ec, ITfComposition* composition) {
    if (composition) {
        ComPtr<ITfRange> range;
        if (SUCCEEDED(composition->GetRange(&range))) {
            ComPtr<ITfContext> context;
            if (SUCCEEDED(range->GetContext(&context))) SetUnderline(ec, context.Get(), range.Get(), false);
        }
    }
    ReleaseComposition();
    return S_OK;
}

// ---- Thread manager events: finish the word when focus moves to another field.

STDMETHODIMP TextService::OnInitDocumentMgr(ITfDocumentMgr*) { return S_OK; }
STDMETHODIMP TextService::OnUninitDocumentMgr(ITfDocumentMgr*) { return S_OK; }
STDMETHODIMP TextService::OnSetFocus(ITfDocumentMgr*, ITfDocumentMgr*) {
    FinishComposition();
    return S_OK;
}
STDMETHODIMP TextService::OnPushContext(ITfContext*) { return S_OK; }
STDMETHODIMP TextService::OnPopContext(ITfContext*) { return S_OK; }

// ---- Display attributes

STDMETHODIMP TextService::EnumDisplayAttributeInfo(IEnumTfDisplayAttributeInfo** enumInfo) {
    if (!enumInfo) return E_INVALIDARG;
    *enumInfo = new (std::nothrow) ::EnumDisplayAttributeInfo();
    return *enumInfo ? S_OK : E_OUTOFMEMORY;
}

STDMETHODIMP TextService::GetDisplayAttributeInfo(REFGUID guid, ITfDisplayAttributeInfo** info) {
    if (!info) return E_INVALIDARG;
    *info = nullptr;
    if (guid != GUID_BuuzDisplayAttribute) return E_INVALIDARG;
    *info = new (std::nothrow) DisplayAttributeInfo();
    return *info ? S_OK : E_OUTOFMEMORY;
}
