import { Component, type ReactNode } from 'react';
export class ToolErrorBoundary extends Component<{children:ReactNode;onRetry:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed ? <div role="alert" className="rounded-2xl p-6 studio-panel space-y-3"><h2 className="font-semibold text-lg">This tool could not open correctly.</h2><p className="text-sm">Your original files have not been changed. Reload the tool to start a fresh form, or choose another tool from the directory.</p><button className="discovery-filter" onClick={this.props.onRetry}>Reload tool</button></div> : this.props.children;}
}
