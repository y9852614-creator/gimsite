
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Feature, AspectRatio, FileData } from './types';
import { BackIcon, DownloadIcon, EditIcon, EyeIcon, SoundIcon, SparklesIcon, Spinner, VideoIcon } from './components/Icons';
import * as geminiService from './services/geminiService';
import { decodeAudioData, fileToDataUrl, parseGeminiError } from './utils/helpers';

const featureConfig = {
    [Feature.IMAGE_EDIT]: { title: 'Edit Image', icon: <EditIcon />, description: 'Use text prompts to modify an existing image.' },
    [Feature.IMAGE_GENERATE]: { title: 'Generate Image', icon: <SparklesIcon />, description: 'Create a unique image from a text description.' },
    [Feature.VIDEO_GENERATE_FROM_TEXT]: { title: 'Generate Video from Text', icon: <VideoIcon />, description: 'Generate a video from a text description.' },
    [Feature.VIDEO_GENERATE_FROM_IMAGE]: { title: 'Generate Video from Image', icon: <VideoIcon />, description: 'Animate a static image with a text prompt.' },
    [Feature.IMAGE_UNDERSTAND]: { title: 'Understand Image', icon: <EyeIcon />, description: 'Get a detailed analysis of an uploaded image.' },
    [Feature.VIDEO_UNDERSTAND]: { title: 'Understand Video', icon: <EyeIcon />, description: 'Analyze a video to get key information and summaries.' },
    [Feature.TTS]: { title: 'Text to Speech', icon: <SoundIcon />, description: 'Convert text into high-quality, natural-sounding audio.' },
};

const App: React.FC = () => {
    const [activeFeature, setActiveFeature] = useState<Feature | null>(null);

    const renderActiveFeature = () => {
        switch (activeFeature) {
            case Feature.IMAGE_EDIT: return <ImageEditing />;
            case Feature.IMAGE_GENERATE: return <ImageGeneration />;
            case Feature.VIDEO_GENERATE_FROM_TEXT: return <VideoGeneration />;
            case Feature.VIDEO_GENERATE_FROM_IMAGE: return <VideoGeneration fromImage />;
            case Feature.IMAGE_UNDERSTAND: return <ImageUnderstanding />;
            case Feature.VIDEO_UNDERSTAND: return <VideoUnderstanding />;
            case Feature.TTS: return <TextToSpeech />;
            default: return <FeatureSelector onSelect={setActiveFeature} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
            <div className="w-full max-w-5xl mx-auto relative">
                <header className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
                        Gemini Creative Suite
                    </h1>
                    <p className="text-gray-400 mt-2">Your AI-powered toolkit for creativity</p>
                </header>
                <main className="bg-gray-800/50 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-sm border border-gray-700">
                    {activeFeature && <BackButton onClick={() => setActiveFeature(null)} />}
                    {renderActiveFeature()}
                </main>
            </div>
        </div>
    );
};

const FeatureSelector: React.FC<{ onSelect: (feature: Feature) => void }> = ({ onSelect }) => (
    <div>
        <h2 className="text-2xl font-semibold text-center mb-6">Choose a Creative Tool</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.values(Feature).map((key) => (
                <FeatureCard
                    key={key}
                    onClick={() => onSelect(key)}
                    title={featureConfig[key].title}
                    icon={featureConfig[key].icon}
                    description={featureConfig[key].description}
                />
            ))}
        </div>
    </div>
);

const FeatureCard: React.FC<{ onClick: () => void; title: string; icon: React.ReactNode; description: string }> = ({ onClick, title, icon, description }) => (
    <button
        onClick={onClick}
        className="bg-gray-800 p-6 rounded-lg text-left hover:bg-gray-700/80 transition-all duration-300 transform hover:-translate-y-1 border border-gray-700 flex flex-col h-full"
    >
        <div className="flex items-center mb-3">
            {icon}
            <h3 className="text-xl font-bold ml-4 text-gray-100">{title}</h3>
        </div>
        <p className="text-gray-400 flex-grow">{description}</p>
    </button>
);

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button onClick={onClick} className="flex items-center mb-6 text-indigo-400 hover:text-indigo-300 transition-colors">
        <BackIcon /> All Tools
    </button>
);

const FileUpload: React.FC<{ onFileSelect: (file: File) => void; accept: string; file: File | null; }> = ({ onFileSelect, accept, file }) => (
    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md">
        <div className="space-y-1 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-500" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div className="flex text-sm text-gray-400">
                <label htmlFor="file-upload" className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-indigo-400 hover:text-indigo-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-900 focus-within:ring-indigo-500">
                    <span>Upload a file</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" accept={accept} onChange={(e) => e.target.files && onFileSelect(e.target.files[0])} />
                </label>
                <p className="pl-1">or drag and drop</p>
            </div>
            {file ? <p className="text-xs text-gray-300">{file.name}</p> : <p className="text-xs text-gray-500">PNG, JPG, MP4 up to 10MB</p>}
        </div>
    </div>
);

const PromptInput: React.FC<{ value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; placeholder: string; }> = ({ value, onChange, placeholder }) => (
    <textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={3}
        className="w-full bg-gray-700 border border-gray-600 rounded-md p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
    />
);

const SubmitButton: React.FC<{ onClick: () => void; isLoading: boolean; text: string; disabled?: boolean; }> = ({ onClick, isLoading, text, disabled = false }) => (
    <button
        onClick={onClick}
        disabled={isLoading || disabled}
        className="w-full flex justify-center bg-indigo-600 text-white font-bold py-3 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-900/50 disabled:cursor-not-allowed transition-colors"
    >
        {isLoading ? <Spinner /> : text}
    </button>
);

const DownloadButton: React.FC<{ fileUrl: string | null; fileName: string; }> = ({ fileUrl, fileName }) => {
    if (!fileUrl) return null;

    const handleDownload = () => {
        if (!fileUrl) return;
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <button
            onClick={handleDownload}
            className="mt-4 bg-green-600 text-white font-bold py-2 px-4 rounded-md hover:bg-green-700 transition-colors flex items-center justify-center w-full"
        >
            <DownloadIcon />
            Download
        </button>
    );
};

const ImageEditing: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = async (selectedFile: File) => {
        setFile(selectedFile);
        const url = await fileToDataUrl(selectedFile);
        setFileUrl(url);
    };

    const handleSubmit = async () => {
        if (!file || !prompt) return;
        setIsLoading(true);
        setResult(null);
        setError(null);
        try {
            const editedImage = await geminiService.editImage(file, prompt);
            setResult(editedImage);
        } catch (e) {
            const { message } = parseGeminiError(e);
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div>
            <h2 className="text-2xl font-semibold mb-4 text-center">{featureConfig[Feature.IMAGE_EDIT].title}</h2>
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <div className="space-y-4">
                    <FileUpload onFileSelect={handleFileSelect} accept="image/*" file={file}/>
                    <PromptInput value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g., Add a retro filter, make it black and white..."/>
                    <SubmitButton 
                        onClick={handleSubmit} 
                        isLoading={isLoading} 
                        text="Edit Image"
                        disabled={!file || !prompt}
                    />
                </div>
                <div className="flex flex-col items-center justify-center space-y-4 min-h-[256px]">
                    <div className="grid grid-cols-2 gap-4 w-full">
                        <div className="flex flex-col items-center">
                            <h3 className="text-lg font-semibold mb-2 text-gray-400">Original</h3>
                            {fileUrl && <img src={fileUrl} alt="Original" className="rounded-lg shadow-lg max-w-full h-auto" />}
                        </div>
                        <div className="flex flex-col items-center">
                            <h3 className="text-lg font-semibold mb-2 text-gray-400">Edited</h3>
                            {isLoading && <div className="w-full h-64 bg-gray-700 rounded-lg flex items-center justify-center"><Spinner /></div>}
                            {error && <p className="text-red-400">{error}</p>}
                            {result && (
                                <div className="w-full text-center">
                                    <img src={result} alt="Edited" className="rounded-lg shadow-lg max-w-full h-auto" />
                                    <DownloadButton fileUrl={result} fileName="edited-image.png" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ImageGeneration: React.FC = () => {
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isKeySelected, setIsKeySelected] = useState(false);

    const checkApiKey = useCallback(async () => {
        if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
            setIsKeySelected(true);
        } else {
            setIsKeySelected(false);
        }
    }, []);

    useEffect(() => {
        checkApiKey();
    }, [checkApiKey]);
    
    const handleSelectKey = async () => {
        if (!window.aistudio) return;
        await window.aistudio.openSelectKey();
        // Assume success to avoid race condition
        setIsKeySelected(true);
    };

    const handleSubmit = async () => {
        if (!prompt) return;
        
        await checkApiKey();
        if (!(window.aistudio && await window.aistudio.hasSelectedApiKey())) {
          setError("API Key not selected. Please select a key and try again.");
          setIsKeySelected(false);
          return;
        }
        
        setIsLoading(true);
        setResult(null);
        setError(null);
        try {
            const generatedImage = await geminiService.generateImage(prompt);
            setResult(generatedImage);
        } catch (e) {
            const { message, isApiKeyError } = parseGeminiError(e);
            if (isApiKeyError) {
                setIsKeySelected(false);
            }
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isKeySelected) {
        return (
            <div className="text-center">
                <h2 className="text-2xl font-semibold mb-4">{featureConfig[Feature.IMAGE_GENERATE].title}</h2>
                <p className="mb-4">Image generation requires an API key. Please select a key to continue.</p>
                <p className="mb-6 text-sm text-gray-400">
                    For more information on billing, please visit the{' '}
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-400 underline">
                        official documentation
                    </a>.
                </p>
                <button onClick={handleSelectKey} className="bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors">
                    Select API Key
                </button>
            </div>
        )
    }

    return (
        <div>
            <h2 className="text-2xl font-semibold mb-4 text-center">{featureConfig[Feature.IMAGE_GENERATE].title}</h2>
            <div className="space-y-4">
                <PromptInput value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g., A robot holding a red skateboard..."/>
                <SubmitButton 
                    onClick={handleSubmit} 
                    isLoading={isLoading} 
                    text="Generate Image"
                    disabled={!prompt}
                />
                <div className="flex flex-col items-center justify-center mt-6 min-h-[256px]">
                    {isLoading && <div className="w-96 h-96 bg-gray-700 rounded-lg flex items-center justify-center"><Spinner /></div>}
                    {error && <p className="text-red-400">{error}</p>}
                    {result && (
                         <div className="flex flex-col items-center">
                            <img src={result} alt="Generated" className="rounded-lg shadow-lg w-96 h-96 object-cover" />
                            <DownloadButton fileUrl={result} fileName="generated-image.png" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const ImageUnderstanding: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = async (selectedFile: File) => {
        setFile(selectedFile);
        const url = await fileToDataUrl(selectedFile);
        setFileUrl(url);
    };

    const handleSubmit = async () => {
        if (!file) return;
        setIsLoading(true);
        setResult(null);
        setError(null);
        try {
            const analysis = await geminiService.understandImage(file);
            setResult(analysis);
        } catch (e) {
            const { message } = parseGeminiError(e);
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            <h2 className="text-2xl font-semibold mb-4 text-center">{featureConfig[Feature.IMAGE_UNDERSTAND].title}</h2>
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <div className="space-y-4">
                    <FileUpload onFileSelect={handleFileSelect} accept="image/*" file={file}/>
                    {fileUrl && <img src={fileUrl} alt="Preview" className="rounded-lg shadow-lg max-w-full h-auto mt-4" />}
                    <SubmitButton 
                        onClick={handleSubmit} 
                        isLoading={isLoading} 
                        text="Analyze Image"
                        disabled={!file}
                    />
                </div>
                <div className="bg-gray-700/50 p-4 rounded-lg min-h-[256px]">
                    <h3 className="text-lg font-semibold mb-2 text-gray-300">Analysis</h3>
                    {isLoading && <div className="flex items-center justify-center h-full"><Spinner /></div>}
                    {error && <p className="text-red-400">{error}</p>}
                    {result && <p className="text-gray-300 whitespace-pre-wrap">{result}</p>}
                </div>
            </div>
        </div>
    );
};


const VideoGeneration: React.FC<{ fromImage?: boolean }> = ({ fromImage = false }) => {
    const [prompt, setPrompt] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [result, setResult] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isKeySelected, setIsKeySelected] = useState(false);

    const checkApiKey = useCallback(async () => {
        if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
            setIsKeySelected(true);
        } else {
            setIsKeySelected(false);
        }
    }, []);

    useEffect(() => {
        checkApiKey();
    }, [checkApiKey]);
    
    const handleSelectKey = async () => {
        if (!window.aistudio) return;
        await window.aistudio.openSelectKey();
        // Assume success to avoid race condition
        setIsKeySelected(true);
    };

    const handleFileSelect = async (selectedFile: File) => {
        setFile(selectedFile);
        const url = await fileToDataUrl(selectedFile);
        setFileUrl(url);
    };

    const handleSubmit = async () => {
        if (!prompt || (fromImage && !file)) return;

        setIsLoading(true);
        setResult(null);
        setError(null);
        setLoadingMessage("Initializing video generation...");

        try {
            await checkApiKey();
            if (!(window.aistudio && await window.aistudio.hasSelectedApiKey())) {
              setError("API Key not selected. Please select a key and try again.");
              setIsKeySelected(false);
              setIsLoading(false);
              return;
            }

            const videoUrl = await geminiService.generateVideo(prompt, aspectRatio, setLoadingMessage, fromImage ? file! : undefined);
            setResult(videoUrl);
        } catch (e) {
            const { message, isApiKeyError } = parseGeminiError(e);
            if (isApiKeyError) {
                setIsKeySelected(false);
            }
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };
    
    const title = fromImage ? featureConfig[Feature.VIDEO_GENERATE_FROM_IMAGE].title : featureConfig[Feature.VIDEO_GENERATE_FROM_TEXT].title;

    if (!isKeySelected) {
        return (
            <div className="text-center">
                <h2 className="text-2xl font-semibold mb-4">{title}</h2>
                <p className="mb-4">Video generation requires an API key. Please select a key to continue.</p>
                <p className="mb-6 text-sm text-gray-400">
                    For more information on billing, please visit the{' '}
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-400 underline">
                        official documentation
                    </a>.
                </p>
                <button onClick={handleSelectKey} className="bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors">
                    Select API Key
                </button>
            </div>
        )
    }

    return (
        <div>
            <h2 className="text-2xl font-semibold mb-4 text-center">{title}</h2>
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <div className="space-y-4">
                    {fromImage && <FileUpload onFileSelect={handleFileSelect} accept="image/*" file={file}/>}
                    {fromImage && fileUrl && <img src={fileUrl} alt="Preview" className="rounded-lg shadow-lg max-w-full h-auto mt-4" />}
                    <PromptInput value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g., A neon hologram of a cat driving at top speed..."/>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Aspect Ratio</label>
                        <div className="flex space-x-4">
                            {(['16:9', '9:16'] as AspectRatio[]).map(ratio => (
                                <button key={ratio} onClick={() => setAspectRatio(ratio)} className={`px-4 py-2 rounded-md transition-colors ${aspectRatio === ratio ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                                    {ratio} {ratio === '16:9' ? '(Landscape)' : '(Portrait)'}
                                </button>
                            ))}
                        </div>
                    </div>
                    <SubmitButton 
                        onClick={handleSubmit} 
                        isLoading={isLoading} 
                        text="Generate Video"
                        disabled={!prompt || (fromImage && !file)}
                    />
                </div>
                <div className="flex flex-col items-center justify-center bg-gray-700/50 p-4 rounded-lg min-h-[256px]">
                    {isLoading && <div className="text-center"><Spinner /><p className="mt-4 text-gray-300">{loadingMessage}</p></div>}
                    {error && <p className="text-red-400">{error}</p>}
                    {result && <video src={result} controls autoPlay loop className="rounded-lg shadow-lg max-w-full h-auto" />}
                </div>
            </div>
        </div>
    );
};

const VideoUnderstanding: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<string | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = async (selectedFile: File) => {
        setFile(selectedFile);
        const url = await fileToDataUrl(selectedFile);
        setFileUrl(url);
    };

    const handleProgress = (p: number) => {
        setProgress(p);
    };

    const handleSubmit = async () => {
        if (!file) return;
        setIsLoading(true);
        setResult(null);
        setError(null);
        setProgress(0);
        try {
            const analysis = await geminiService.understandVideo(file, handleProgress);
            setResult(analysis);
        } catch (e) {
            const { message } = parseGeminiError(e);
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            <h2 className="text-2xl font-semibold mb-4 text-center">{featureConfig[Feature.VIDEO_UNDERSTAND].title}</h2>
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <div className="space-y-4">
                    <FileUpload onFileSelect={handleFileSelect} accept="video/mp4" file={file}/>
                    {fileUrl && <video src={fileUrl} controls className="rounded-lg shadow-lg max-w-full h-auto mt-4" />}
                    <SubmitButton 
                        onClick={handleSubmit} 
                        isLoading={isLoading} 
                        text="Analyze Video"
                        disabled={!file}
                    />
                </div>
                <div className="bg-gray-700/50 p-4 rounded-lg min-h-[256px]">
                    <h3 className="text-lg font-semibold mb-2 text-gray-300">Analysis</h3>
                    {isLoading && (
                        <div className="text-center">
                            <p className="mb-2">Analyzing frames...</p>
                            <div className="w-full bg-gray-600 rounded-full h-2.5">
                                <div className="bg-indigo-500 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
                            </div>
                            <p className="mt-2 text-sm">{progress}%</p>
                        </div>
                    )}
                    {error && <p className="text-red-400">{error}</p>}
                    {result && !isLoading && <p className="text-gray-300 whitespace-pre-wrap">{result}</p>}
                </div>
            </div>
        </div>
    );
};

const TextToSpeech: React.FC = () => {
    const [text, setText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);

    useEffect(() => {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        return () => {
            audioContextRef.current?.close();
        };
    }, []);

    const handleSubmit = async () => {
        if (!text || !audioContextRef.current) return;
        setIsLoading(true);
        setError(null);

        try {
            const audioData = await geminiService.generateSpeech(text);
            const audioBuffer = await decodeAudioData(audioData, audioContextRef.current);
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);
            source.start(0);
        } catch (e) {
            const { message } = parseGeminiError(e);
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div>
             <h2 className="text-2xl font-semibold mb-4 text-center">{featureConfig[Feature.TTS].title}</h2>
             <div className="space-y-4 max-w-lg mx-auto">
                <PromptInput value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text here to generate audio..."/>
                <SubmitButton 
                    onClick={handleSubmit} 
                    isLoading={isLoading} 
                    text="Generate Speech"
                    disabled={!text}
                />
                {error && <p className="text-red-400 text-center mt-4">{error}</p>}
             </div>
        </div>
    );
};

export default App;
