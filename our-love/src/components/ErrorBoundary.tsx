import { Component, type ReactNode } from 'react'
export default class ErrorBoundary extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  render() { return this.state.err ? <main className="p-10 text-center space-y-3"><p>حصلت مشكلة غير متوقعة.</p><button className="btn" onClick={() => location.reload()}>إعادة تحميل</button></main> : this.props.children }
}
