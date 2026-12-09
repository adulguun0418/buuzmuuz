#pragma once
#include <msctf.h>

#include <new>
#include <utility>

// Runs a lambda as a TSF edit session (the only way to read or change document text).
template <class F>
class EditSession final : public ITfEditSession {
public:
    explicit EditSession(F fn) : fn_(std::move(fn)) {}

    STDMETHODIMP QueryInterface(REFIID riid, void** ppv) override {
        if (!ppv) return E_INVALIDARG;
        if (riid == IID_IUnknown || riid == IID_ITfEditSession) {
            *ppv = static_cast<ITfEditSession*>(this);
            AddRef();
            return S_OK;
        }
        *ppv = nullptr;
        return E_NOINTERFACE;
    }
    STDMETHODIMP_(ULONG) AddRef() override { return static_cast<ULONG>(InterlockedIncrement(&ref_)); }
    STDMETHODIMP_(ULONG) Release() override {
        const LONG r = InterlockedDecrement(&ref_);
        if (r == 0) delete this;
        return static_cast<ULONG>(r);
    }
    STDMETHODIMP DoEditSession(TfEditCookie ec) override {
        fn_(ec);
        return S_OK;
    }

private:
    LONG ref_ = 1;
    F fn_;
};

// TF_ES_ASYNCDONTCARE runs the session right away when the document can be
// locked (the usual case inside key handlers), otherwise as soon as it can.
template <class F>
HRESULT RunEditSession(ITfContext* context, TfClientId clientId, F fn) {
    auto* session = new (std::nothrow) EditSession<F>(std::move(fn));
    if (!session) return E_OUTOFMEMORY;
    HRESULT hrSession = E_FAIL;
    const HRESULT hr = context->RequestEditSession(clientId, session,
                                                   TF_ES_ASYNCDONTCARE | TF_ES_READWRITE, &hrSession);
    session->Release();
    return FAILED(hr) ? hr : hrSession;
}
