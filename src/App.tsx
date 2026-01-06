// src/App.tsx
import React, { useState } from "react";
import { PlusOutlined } from "@ant-design/icons";
import { Image, Upload } from "antd";
import type { GetProp, UploadFile, UploadProps } from "antd";
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  closestCenter,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type FileType = Parameters<GetProp<UploadProps, "beforeUpload">>[0];

const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

const SortableItem: React.FC<{
  id: string;
  children: React.ReactNode;
}> = ({ id, children }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: transform ? CSS.Transform.toString(transform) : undefined,
    transition: transition ?? "transform 150ms ease",
    opacity: isDragging ? 0 : 1, // 隐藏正在被拖拽的原项，保留空位
    cursor: isDragging ? "grabbing" : "grab",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  );
};

const App: React.FC = () => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [fileList, setFileList] = useState<UploadFile[]>([
    // ...你的初始数据（保持不变）
  ]);

  const [activeItem, setActiveItem] = useState<UploadFile | null>(null);

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType);
    }
    setPreviewImage(file.url || (file.preview as string));
    setPreviewOpen(true);
  };

  const handleChange: UploadProps["onChange"] = ({ fileList: newFileList }) =>
    setFileList(newFileList);

  const onDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    setActiveItem(fileList.find((f) => String(f.uid) === id) ?? null);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fileList.findIndex(
        (f) => String(f.uid) === String(active.id)
      );
      const newIndex = fileList.findIndex(
        (f) => String(f.uid) === String(over.id)
      );
      if (oldIndex >= 0 && newIndex >= 0)
        setFileList((prev) => arrayMove(prev, oldIndex, newIndex));
    }
    setActiveItem(null);
  };

  const uploadButton = (
    <button style={{ border: 0, background: "none" }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>Upload</div>
    </button>
  );

  return (
    <>
      <DndContext
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={fileList.map((f) => String(f.uid))}
          strategy={rectSortingStrategy}
        >
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            listType="picture-card"
            fileList={fileList}
            onPreview={handlePreview}
            onChange={handleChange}
            itemRender={(originNode, file) => {
              return (
                <SortableItem id={String(file.uid)}>{originNode}</SortableItem>
              );
            }}
          >
            {fileList.length >= 8 ? null : uploadButton}
          </Upload>
        </SortableContext>

        <DragOverlay>
          {activeItem ? (
            // 渲染一个简洁的拖拽浮层（可根据需求美化）
            <div
              style={{
                width: 104,
                height: 104,
                boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
                borderRadius: 6,
                overflow: "hidden",
              }}
            >
              <img
                src={
                  activeItem.url ||
                  (activeItem.preview as string) ||
                  "https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
                }
                alt={activeItem.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {previewImage && (
        <Image
          preview={{
            open: previewOpen,
            onOpenChange: (visible) => setPreviewOpen(visible),
            afterOpenChange: (visible) => !visible && setPreviewImage(""),
          }}
          src={previewImage}
        />
      )}
    </>
  );
};

export default App;
